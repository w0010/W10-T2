<!-- SkullHalftone.svelte: the W10-T2 skulls as a line halftone ("frottage": paper over a grain, shaded with graphite).
     SCENE   static/skull/skull.glb is exported from Brad's Blender rig (design/skull-motion.blend): two skulls sharing
             one model, his camera (420mm), two suns, and his animation (frames 0–100). Light linking: site_key lights
             the main skull, site_key_back the back skull (its strength ratio sets how dark the back skull reads).
     PASS 1  light only, into an off-screen target: (sun · normal-map) × AO × cavity × light strength.
     PASS 2  the grain in screen space; thickness follows that light (0 when unlit, else 0.04 + 1.06 · brightness^0.8; the brightest ~8% fuse solid). The image is
             mirrored by default (`mirror`), so the skull ends facing left (false = Brad's original, facing right); the rings stay centred on the button.
     GRAINS  rings (signature) · lines · hatch · frottage · print. `regions` picks one per painted mask region
             (black, red, green, blue; a 2nd render of the skull outputs the mask; soft edges blend the grains).
     PRINT   a fingerprint: ridges are the contour lines of a distance field (like an SDF), slowly warped.
               loop  = distance to a ray (core → past the tip): the hairpin, legs exiting past the tip. Smooth-min'd,
                       on the delta's side only, with flat contours folded through the delta point: the triangle.
               whorl = distance to the rod, bent toward B, swirled by twist (0 = oval, 1 = spiral, 2 = tight S).
               arch  = flat contours with a bump at the core (tip sets its height).
             Minutiae (Larkin & Fletcher, "are fingerprints holograms?"): + charge · atan2(p − point)/2π each,
             one ridge ends or forks there.
     TIMING  the animation is an event, not scroll-scrubbed:
               arriving at the page bottom plays it in 0.5 s and it holds there; scrolling back up reverses it at the
               same speed. No timers. Hovering the button also plays it, and it reverses when the pointer leaves
               (unless the page is at its end). Hovering the button loosens the rings (1.5u → 2u at REF_W, scaled with the width), once the animation has reached its end; the jaw is all Brad's keys.
             The back skull's and back light's keys play as holds (stepped). Reduced motion: no tween.
     DEBUG   ?skull=light shows the raw light pass (compare with Blender's render, mirrored); ?skull=mask the regions.
     COST    loads one screen ahead; renders only while visible. By default Polyspace keeps running underneath
             (two 3D scenes at once); pauseBackground hides the background while the skull shows. -->
<script lang="ts" module>
	export type Print = {
		type: 'loop' | 'whorl' | 'arch';
		core: [number, number]; // stage fractions
		tip: [number, number]; // end of the rod (loop: points to where the ridges exit)
		delta: [number, number]; // loop only: where the ridge systems meet
		bend: [number, number]; // whorl only: the middle of the rod is pulled toward this point (at the C–T midpoint = straight)
		twist: number; // whorl only: 0, 1 or 2
	};
	export type Grain = 'rings' | 'lines' | 'hatch' | 'frottage' | 'print';
	// what the Skull lab edits and saves (static/skull/settings.json); Contact loads it
	export type SkullSettings = {
		mode: Grain;
		regions: [Grain, Grain, Grain, Grain] | null;
		print: Print;
		minutiae: [number, number, number][];
		background: 'through' | 'block';
		mirror?: boolean; // true (default) = facing left; false = Brad's original Blender shot, facing right
	};
	export const PRINT: Print = { type: 'loop', core: [0.5, 0.42], tip: [0.56, 0.56], delta: [0.36, 0.62], bend: [0.53, 0.49], twist: 0 };
	// print grain: a starting set of ridge endings / forks around the stage centre (tune in /system's Skull lab)
	export const MINUTIAE: [number, number, number][] = [
		[0.47, 0.42, 1], [0.55, 0.47, -1], [0.41, 0.58, 1], [0.6, 0.62, 1], [0.5, 0.7, -1], [0.36, 0.45, -1]
	];
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { holdBackground, pixelRatio } from './scene';

	type Mode = Grain;
	let {
		mode = 'rings',
		hover = false,
		center = [0.5, 0.5],
		background = 'through',
		pauseBackground = false,
		aim = [0, 0],
		minutiae = MINUTIAE,
		print = PRINT,
		flat = false,
		regions,
		mirror = true,
		avoid = 0,
		floor = 0
	}: {
		mode?: Mode;
		hover?: boolean; // the button: loosens the rings and replays the animation
		center?: [number, number]; // ring centre (the button), as a fraction of the stage
		// how the page background (Polyspace) shows: 'through' = visible in the gaps between lines, even inside the
		// skulls; 'block' = the FRONT skull's mass is solid page colour (the back skull's gaps stay see-through)
		background?: 'through' | 'block';
		pauseBackground?: boolean; // true = old behaviour: pause and hide Polyspace while the skull is on screen
		aim?: [number, number]; // pointer over the button, each −1 … 1 (x: left→right edge, y: top→bottom); camera orbit
		minutiae?: [number, number, number][]; // print grain: [x, y as a fraction of the stage, charge ±1], up to 8
		print?: Print; // print grain: pattern type and its control points
		// a grain per painted region (static/skull/*-mask.png, Brad's Substance masks): [black, red, green, blue].
		// Unset = `mode` everywhere.
		regions?: [Mode, Mode, Mode, Mode];
		mirror?: boolean; // true = facing left (mirrored), false = facing right (as shot in Blender)
		avoid?: number; // phones: px from the canvas top that the skull must stay below (the text's bottom)
		floor?: number; // phones: px from the canvas top that the skull must stay above (the button's top); 0 = the footer
		flat?: boolean; // lab only: show the grain over the whole frame at mid light, without the skull
	} = $props();

	const MODES: Record<Mode, number> = { rings: 0, lines: 1, hatch: 2, frottage: 3, print: 4 };
	const MAX_MINUTIAE = 8;
	const PLAY = 0.5; // s, full play (and full reverse)
	const STEPPED = /^(back_|skull_back_pivot|site_key_back)/; // these play as holds
	// Camera orbit (hover only, landed only): the camera circles the front skull about the vertical axis.
	// Pointer at the button's left edge = ORBIT one way, right edge = the other. Eased like Polyspace's mouse (0.08/frame).
	// Line spacing scales with the stage width, like the skull itself (the Blender camera fits the width): it's tuned
	// on ultrawide (1.5u at REF_W CSS px wide) and every narrower screen gets the same lines, proportionally finer.
	// ponytail: REF_W assumes a 3440px-wide ultrawide; set it to the screen it was tuned on
	const REF_W = 3440;
	// Phones and tablets (< NARROW px, the layout's breakpoint): the skull is sized by screen HEIGHT instead (Figma
	// 311:2675): the front skull SKULL_H of the screen tall, centred, a row above the footer, shrunk only if it
	// would reach the text box (`avoid`) or the screen's sides (2 rows margin). Wider screens keep Brad's width-fit framing.
	const NARROW = 1200;
	const SKULL_H = 0.55;
	const ORBIT = (5 * Math.PI) / 180; // 5°, left/right
	const ORBIT_Y = (1.5 * Math.PI) / 180; // 1.5°, up/down (the button is short, so the full range is only ~1 row of travel)
	const ORBIT_Y_SIGN = -1; // reversed to match left/right (Brad, Nov 2026)
	const ORBIT_SIGN = 1; // flip to −1 if left/right feel reversed (set for the mirrored image; unmirrored flips it)

	let canvas: HTMLCanvasElement;
	let kick = () => {};
	let onHover = (_v: boolean) => {}; // set once the scene is loaded
	// ring loosening: 0 → 1 only while the button is hovered AND the animation has reached its end (set per frame)
	const h = new Tween(0, { duration: 450, easing: cubicOut });
	const loosen = (on: boolean) => {
		if (h.target !== (on ? 1 : 0)) h.set(on ? 1 : 0, { duration: prefersReducedMotion.current ? 0 : 450 });
	};
	$effect(() => {
		if (!hover) loosen(false);
	});
	$effect(() => {
		void [mode, center, h.current, background, minutiae.flat(), JSON.stringify(print), flat, regions?.join(), mirror, avoid, floor];
		kick();
	});
	$effect(() => onHover(hover)); // the button replays the animation

	const LIGHT_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
	const LIGHT_FRAG = /* glsl */ `
uniform sampler2D uNm, uOcc, uMask;
uniform float uPass;    // 0 = light, 1 = the region mask (Brad's painted RGB + black)
uniform mat3 uNrmMat;   // object → view (object-space normal maps)
uniform vec3 uLight;    // view space, toward the light
uniform float uGain;    // this light's strength relative to the main key
uniform float uFront;   // 1 = the front skull (its mass can block the background), 0 = the back skull
varying vec2 vUv;
void main() {
	if (uPass > 0.5) { gl_FragColor = vec4(texture2D(uMask, vUv).rgb, 1.0); return; }
	vec3 n = normalize(uNrmMat * (texture2D(uNm, vUv).xyz * 2.0 - 1.0));
	float lum = max(dot(n, uLight), 0.0);            // no ambient floor: unlit is exactly 0
	vec3 o = texture2D(uOcc, vUv).rgb;
	lum *= mix(1.0, o.r, 0.85) * mix(1.0, o.g, 0.6) * uGain;
	gl_FragColor = vec4(clamp(lum, 0.0, 1.0), uFront, 0.0, 1.0); // R light, G which skull (depth-tested)
}`;
	const HALF_VERT = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

	// Vector-monitor finish. PERSIST: phosphor integration. The screen glows with the energy it received lately,
	// decaying each frame (glow = new·(1−d) + old·d): still rings reach full brightness, moving ones spread their
	// energy and come out dimmer and smeared, as on a real tube. Half-float, so the decay never sticks at an 8-bit
	// step. SHOW: the glow plus a slight bloom (16 taps around each pixel, 3 and 7 css px out), never stored in the
	// trail (it would feed back and build up). Premultiplied throughout, so it glows over the see-through gaps.
	const DAMP = 0.6; // persistence per frame: higher = longer, dimmer trails
	const GLOW = 0.35; // bloom strength
	const QUAD_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
	const PERSIST_FRAG = /* glsl */ `
uniform sampler2D uNew, uOld; uniform float uDamp; varying vec2 vUv;
void main() { gl_FragColor = mix(texture2D(uNew, vUv), texture2D(uOld, vUv), uDamp); }`;
	const SHOW_FRAG = /* glsl */ `
uniform sampler2D uTrail; uniform vec2 uPx; uniform float uGlow; varying vec2 vUv;
void main() {
	vec4 g = vec4(0.0);
	for (int i = 0; i < 8; i++) {
		vec2 d = vec2(cos(float(i) * 0.785398), sin(float(i) * 0.785398)) * uPx;
		g += texture2D(uTrail, vUv + 3.0 * d) + texture2D(uTrail, vUv + 7.0 * d);
	}
	gl_FragColor = min(texture2D(uTrail, vUv) + g / 16.0 * uGlow, 1.0);
}`;
	const HALF_FRAG = /* glsl */ `
uniform sampler2D uLum, uRegions;
uniform vec4 uReg;     // the grain for each region: black, red, green, blue (mode numbers)
uniform vec2 uRes, uCenter;   // device px, GL coords (y up)
uniform float uPeriod, uPhase, uMirror;
uniform int uMode;
uniform vec3 uInk, uBg;
uniform float uBlock;   // 1 = the skull's mass is opaque page colour
uniform vec3 uPts[${MAX_MINUTIAE}];  // print: minutiae, xy device px (GL), z charge (0 = unused)
uniform int uPrint;                  // 0 loop, 1 whorl, 2 arch
uniform vec2 uCore, uTip, uDelta, uBend;    // device px (GL)
uniform float uTwist, uFlat;
float sdSeg(vec2 p, vec2 a, vec2 b) {
	vec2 pa = p - a, ba = b - a;
	return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0));
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
// the substrate: a gradient line pattern, 0 at a line's centre, 1 halfway between lines (a triangle wave).
// Continuous even where the print's phase jumps by whole numbers, so no seams.
float tri(float x) { return 2.0 * abs(fract(x + 0.5) - 0.5); }
float substrate(int mode, vec2 p, vec2 d, float r) {
	if (mode == 1) return tri(dot(d, vec2(0.5, 0.866)) / uPeriod - uPhase);
	// hatch: the cross lines sit 0.45 higher in the substrate, so they only print where the light is brighter
	else if (mode == 2) return min(tri(dot(d, vec2(0.5, 0.866)) / uPeriod - uPhase), tri(dot(d, vec2(0.866, -0.5)) / uPeriod) + 0.45);
	else if (mode == 3) return tri(r / uPeriod - uPhase + (fbm(p / (uPeriod * 9.0)) - 0.5) * 2.4);
	else if (mode == 4) {
		vec2 w = p / uRes.y * 2.5;  // the warp is fixed to the screen, so hover loosening doesn't shift it
		vec2 q = p + (vec2(fbm(w), fbm(w + 7.3)) - 0.5) * uRes.y * 0.05;
		float k = uPeriod * 1.5, F;
		if (uPrint == 2) {
			float a = length(uTip - uCore), sd = (q.x - uCore.x) / (a * 1.6 + 1.0);
			F = (uCore.y - q.y) + a * exp(-sd * sd);
		} else {
			vec2 dir = normalize(uTip - uCore + 1e-4);
			// loop: the rod runs on past the tip (a ray), so the hairpin's legs exit that way
			vec2 end = uPrint == 0 ? uCore + dir * 1e4 : uTip;
			if (uPrint == 1) { // whorl: swirl the rod's oval into an S (strong at the middle, fading outward)
				vec2 mid = (uCore + uTip) * 0.5, e = q - mid;
				float a = uTwist * 1.1 * exp(-length(e) / (uRes.y * 0.25));
				q = mid + mat2(cos(a), sin(a), -sin(a), cos(a)) * e;
			}
			if (uPrint == 1) { // whorl bend (like Blender's Bend modifier): push space toward B, most at the middle,
				// none at the poles; smooth, so the ridges don't fold unless B is pulled about half the rod's length
				vec2 ax = uTip - uCore, mid = (uCore + uTip) * 0.5, e = q - mid;
				float L = max(length(ax), 1.0), uu = 2.0 * dot(e, ax) / (L * L), v = dot(e, vec2(-ax.y, ax.x)) / L;
				float g = max(0.0, 1.0 - uu * uu); g *= g;
				q -= (uBend - mid) * g * exp(-v * v / (0.36 * L * L));
			}
			F = sdSeg(q, uCore, end);
			if (uPrint == 0) {
				// the flat system, on the delta's side of the rod only; the fold through D is the delta's lower arm
				float dy = q.y - uDelta.y, kf = k * 0.3;
				float A = sdSeg(uDelta, uCore, end) + sqrt(dy * dy + kf * kf) - kf;
				vec2 nrm = vec2(-dir.y, dir.x);
				float side = smoothstep(-k, k, dot(q - uCore, nrm) * sign(dot(uDelta - uCore, nrm)));
				F = mix(F, smin(F, A, k), side);
			}
		}
		float x = F / uPeriod - uPhase;
		for (int i = 0; i < ${MAX_MINUTIAE}; i++) { vec2 e = p - uPts[i].xy; x += uPts[i].z * atan(e.y, e.x) / 6.2831853; }
		return tri(x);
	}
	return tri(r / uPeriod - uPhase);
}
void main() {
	vec2 p = gl_FragCoord.xy;
	vec2 uv = p / uRes;
	if (uMirror > 0.5) uv.x = 1.0 - uv.x;
	vec4 s = uFlat > 0.5 ? vec4(0.45, 0.0, 0.0, 1.0) : texture2D(uLum, uv);
	if (s.a < 0.5) discard;
	vec2 d = p - uCenter;
	float r = length(d);
	float lum = s.r;
	if (uMode == 9) { gl_FragColor = vec4(vec3(lum), 1.0); return; } // ?skull=light: the raw light pass
	// zero light = no line; the faintest light (1/255, the target's smallest step) still gets a hairline
	float t = lum < 1.0 / 255.0 ? 0.0 : 0.04 + 1.06 * pow(lum, 0.8);   // t ≥ 1 fills solid: the top highlights fuse
	// Like Brad's Photoshop stack: the regions' substrates are masked together into ONE substrate, then hard-mixed
	// with the light once: ink where substrate < line thickness. (Thresholding each region apart ghosts the edges.)
	// ponytail: all four substrates are computed every pixel; skip duplicates if it's slow
	vec3 m = uFlat > 0.5 ? vec3(0.0) : texture2D(uRegions, uv).rgb;
	if (uMode == 10) { gl_FragColor = vec4(m, 1.0); return; } // ?skull=mask: the region mask
	float wk = max(0.0, 1.0 - m.r - m.g - m.b);
	float S = (wk * substrate(int(uReg.x), p, d, r) + m.r * substrate(int(uReg.y), p, d, r)
	         + m.g * substrate(int(uReg.z), p, d, r) + m.b * substrate(int(uReg.w), p, d, r)) / max(wk + m.r + m.g + m.b, 1e-4);
	float aa = fwidth(S);
	float ink = 1.0 - smoothstep(t - aa, t + aa, S); // the hard mix
	ink *= step(1.0 / 255.0, lum);                 // the edge anti-aliasing would otherwise leave a hairline at t = 0
	if (uBlock > 0.5 && s.g > 0.5) gl_FragColor = vec4(mix(uBg, uInk, ink), 1.0);  // front skull: opaque mass hides Polyspace
	else gl_FragColor = vec4(uInk * ink, ink);                           // gaps transparent: Polyspace shows through
}`;

	onMount(() => {
		let dispose = () => {};
		let started = false;
		const near = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting || started) return;
				started = true;
				near.disconnect();
				start().then((d) => (dispose = d));
			},
			{ rootMargin: '0px 0px 100% 0px' } // load one screen ahead
		);
		near.observe(canvas);
		return () => {
			near.disconnect();
			dispose();
		};
	});

	async function start() {
		const THREE = await import('three');
		const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
		const { DRACOLoader } = await import('three/examples/jsm/loaders/DRACOLoader.js');

		const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
		renderer.setClearColor(0x000000, 0);
		renderer.debug.checkShaderErrors = import.meta.env.DEV; // see Polyspace.svelte
		const target = new THREE.WebGLRenderTarget(1, 1);
		const maskTarget = new THREE.WebGLRenderTarget(1, 1); // the region mask, same view
		const halfTarget = new THREE.WebGLRenderTarget(1, 1); // this frame's halftone, before persistence
		const glowTarget = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
		const trail = [glowTarget(), glowTarget()]; // [last, next], swapped each frame

		const draco = new DRACOLoader().setDecoderPath('/draco/');
		const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync('/skull/skull.glb');
		draco.dispose();
		const scene = gltf.scene;
		const camera = gltf.cameras[0] as THREE.PerspectiveCamera;
		const hfov0 = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect); // Blender fits width

		const tex = (url: string) => {
			const t = new THREE.TextureLoader().load(url, () => kick());
			t.flipY = false; // glTF UV convention
			return t;
		};
		const maps = {
			cranium: [tex('/skull/cranium-nm.png'), tex('/skull/cranium-occ.png'), tex('/skull/cranium-mask.png')],
			jaw: [tex('/skull/jaw-nm.png'), tex('/skull/jaw-occ.png'), tex('/skull/jaw-mask.png')]
		};
		const lightOf = (mesh: string) => (mesh.startsWith('back_') ? 'site_key_back' : 'site_key');
		const lightNodes = { site_key: scene.getObjectByName('site_key')!, site_key_back: scene.getObjectByName('site_key_back')! };
		const lightInt = (n: string) => (gltf.parser.json.extensions?.KHR_lights_punctual?.lights ?? []).find((l: { name: string }) => l.name === n)?.intensity ?? 1;
		const gain = { site_key: 1, site_key_back: lightInt('site_key_back') / lightInt('site_key') };
		const lightView = { site_key: new THREE.Vector3(), site_key_back: new THREE.Vector3() };

		const meshes: THREE.Mesh[] = [];
		const pass = { value: 0 }; // shared by every mesh: 0 = light, 1 = region mask
		scene.traverse((o) => {
			if (!(o as THREE.Mesh).isMesh) return;
			const m = o as THREE.Mesh;
			const part = /jaw/.test(m.name) ? 'jaw' : 'cranium';
			const L = lightOf(m.name) as keyof typeof lightView;
			const mat = new THREE.ShaderMaterial({
				vertexShader: LIGHT_VERT,
				fragmentShader: LIGHT_FRAG,
				uniforms: {
					uNm: { value: maps[part][0] },
					uOcc: { value: maps[part][1] },
					uMask: { value: maps[part][2] },
					uPass: pass,
					uNrmMat: { value: new THREE.Matrix3() },
					uLight: { value: lightView[L] },
					uGain: { value: gain[L] },
					uFront: { value: m.name.startsWith('back_') ? 0 : 1 }
				}
			});
			m.material = mat;
			const mv = new THREE.Matrix4();
			m.onBeforeRender = (_r, _s, cam) => {
				mv.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
				mat.uniforms.uNrmMat.value.getNormalMatrix(mv);
			};
			meshes.push(m);
		});

		// Brad's animation: all clips on one clock; the back pair plays as holds
		const mixer = new THREE.AnimationMixer(scene);
		let duration = 0;
		const actions: THREE.AnimationAction[] = [];
		for (const clip of gltf.animations) {
			for (const track of clip.tracks) if (STEPPED.test(track.name)) track.setInterpolation(THREE.InterpolateDiscrete);
			const a = mixer.clipAction(clip);
			a.setLoop(THREE.LoopOnce, 1);
			a.clampWhenFinished = true;
			a.play();
			actions.push(a);
			duration = Math.max(duration, clip.duration);
		}
		// Set every action's time directly. (mixer.setTime can't: once a LoopOnce action hits its end it pauses
		// itself, and later setTime calls never move it again.) Clamped, so the exact end shows the last key.
		const pose = (p: number) => {
			const t = Math.min(1, Math.max(0, p)) * duration;
			for (const a of actions) ((a.paused = false), (a.enabled = true), (a.time = t));
			mixer.update(0);
		};

		// The front skull's box in Blender's 16:9 frame at the end pose (fractions, y down): phones frame around it.
		const BLENDER_ASPECT = 16 / 9;
		const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov0 / 2) / BLENDER_ASPECT));
		const box = (() => {
			camera.aspect = BLENDER_ASPECT;
			camera.fov = vfov;
			camera.clearViewOffset();
			pose(1);
			scene.updateMatrixWorld(true);
			camera.updateMatrixWorld(true);
			const v = new THREE.Vector3(), b = { x0: 1, x1: 0, y0: 1, y1: 0 };
			for (const m of meshes) {
				if (m.name.startsWith('back_')) continue;
				const pos = m.geometry.attributes.position;
				for (let i = 0; i < pos.count; i += 3) {
					v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera);
					const x = (v.x + 1) / 2, y = (1 - v.y) / 2;
					b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
				}
			}
			return b;
		})();

		const quad = new THREE.Mesh(
			new THREE.PlaneGeometry(2, 2),
			new THREE.ShaderMaterial({
				vertexShader: HALF_VERT,
				fragmentShader: HALF_FRAG,
				blending: THREE.NoBlending,
				depthTest: false,
				uniforms: {
					uLum: { value: target.texture },
					uRegions: { value: maskTarget.texture },
					uReg: { value: new THREE.Vector4() },
					uRes: { value: new THREE.Vector2() },
					uCenter: { value: new THREE.Vector2() },
					uPeriod: { value: 1 },
					uPhase: { value: 0 },
					uMirror: { value: 1 },
					uMode: { value: 0 },
					uInk: { value: new THREE.Color() },
					uBg: { value: new THREE.Color() },
					uBlock: { value: 0 },
					uPts: { value: Array.from({ length: MAX_MINUTIAE }, () => new THREE.Vector3()) },
					uPrint: { value: 0 },
					uCore: { value: new THREE.Vector2() },
					uTip: { value: new THREE.Vector2() },
					uDelta: { value: new THREE.Vector2() },
					uBend: { value: new THREE.Vector2() },
					uTwist: { value: 0 },
					uFlat: { value: 0 }
				}
			})
		);
		const post = new THREE.Scene();
		post.add(quad);
		const postCam = new THREE.Camera();
		const fx = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
			new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader, uniforms, blending: THREE.NoBlending, depthTest: false });
		const persist = fx(PERSIST_FRAG, { uNew: { value: halfTarget.texture }, uOld: { value: null }, uDamp: { value: DAMP } });
		const show = fx(SHOW_FRAG, { uTrail: { value: null }, uPx: { value: new THREE.Vector2() }, uGlow: { value: GLOW } });
		const fxQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), persist);
		const fxScene = new THREE.Scene();
		fxScene.add(fxQuad);
		const H = (quad.material as THREE.ShaderMaterial).uniforms;
		const cs = getComputedStyle(canvas);
		// raw sRGB: this shader writes straight to the screen, so skip three's linear conversion (it made the
		// shadow pure black and the ink too dark)
		const rgb = (v: string, fallback: string) => {
			const h = (v.trim() || fallback).replace('#', '');
			return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
		};
		H.uInk.value.setRGB(...rgb(cs.getPropertyValue('--accent'), '#8fe3d0'));
		H.uBg.value.setRGB(...rgb(cs.getPropertyValue('--skull-shadow'), '#0b0d0d')); // block mode: the skulls' unlit mass
		const u = parseFloat(cs.getPropertyValue('--u')) || 9.6;
		const row = parseFloat(cs.getPropertyValue('--row')) || 24;
		const DEBUG = new URLSearchParams(location.search).get('skull'); // 'light' | 'mask'

		// --- the event: progress p eases toward `goal` at full range per PLAY seconds
		const section = (canvas.closest('section') ?? canvas) as HTMLElement;
		const isLast = () => [...document.querySelectorAll('main section')].at(-1) === section;
		// Played = the pose it holds while the page is at its end, or the button is hovered. No timers: it plays on
		// arriving, holds as long as you stay, and rewinds when you scroll back up (or the pointer leaves).
		let p = 0, goal = 0, last = performance.now();
		let bottom = false, hovering = false;
		const settle = () => {
			goal = bottom || hovering ? 1 : 0;
			kick();
		};
		const fromEnd = () => document.documentElement.scrollHeight - innerHeight - scrollY;
		const onScroll = () => {
			// arrives within 8px of the page end; leaves once the end is a quarter screen away, so a small bounce or
			// a phone's address bar moving doesn't flip it back and forth
			const now = isLast() && fromEnd() <= (bottom ? innerHeight / 4 : 8);
			if (now !== bottom) ((bottom = now), settle());
		};
		onHover = (v) => {
			if (v !== hovering) ((hovering = v), settle());
		};
		addEventListener('scroll', onScroll, { passive: true });

		let visible = false, raf = 0, release: (() => void) | null = null;
		const t0 = performance.now();
		const tmp = new THREE.Vector3(), q = new THREE.Quaternion();
		// the camera's own pose from Blender (it isn't animated), and the front skull it orbits
		const camPos0 = camera.position.clone(), camQuat0 = camera.quaternion.clone();
		const front = scene.getObjectByName('skull_pivot')!;
		const up = new THREE.Vector3(0, 1, 0), pivot = new THREE.Vector3(), qOrbit = new THREE.Quaternion(), qPitch = new THREE.Quaternion();
		const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camQuat0); // the camera's own sideways axis
		let orbit = 0, tilt = 0; // current angles, eased toward their targets
		const frame = (now: number) => {
			raf = 0;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			if (p !== goal) {
				const step = dt / PLAY;
				p = goal > p ? Math.min(goal, p + step) : Math.max(goal, p - step);
				p = Math.min(1, Math.max(0, p));
				if (prefersReducedMotion.current) p = goal;
			}
			if (!visible) {
				if (p !== goal) raf = requestAnimationFrame(frame); // finish the move even off screen
				return;
			}
			const still = prefersReducedMotion.current;
			const w = canvas.clientWidth, ht = canvas.clientHeight;
			const dpr = pixelRatio(w, ht, 2); // at most 2×, and capped further on touch devices (scene.ts)
			const W = Math.round(w * dpr), Hh = Math.round(ht * dpr);
			if (canvas.width !== W || canvas.height !== Hh) {
				renderer.setPixelRatio(dpr);
				renderer.setSize(w, ht, false);
				for (const t of [target, maskTarget, halfTarget, ...trail]) t.setSize(W, Hh);
			}
			const fh = Math.min(ht, innerHeight);
			let frameW = w; // the Blender frame's width on screen (line spacing follows it)
			if (innerWidth >= NARROW) {
				// Blender's camera fits the width (16:9); keep that horizontal framing at any stage aspect.
				// The Blender frame maps onto the FRAME: the last screen-height of the canvas (where it lands at the
				// page end), fitting its width. Any canvas above that extends the same view upward.
				camera.aspect = w / fh;
				camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov0 / 2) / camera.aspect));
				camera.setViewOffset(w, fh, 0, fh - ht, w, ht); // also updates the projection
			} else {
				// phones: size by height, in the open space between the text above (`avoid`) and the button below
				// (`floor`), a row clear of each, and centred there. With no floor given it stands a row above the footer
				// (the canvas runs a footer under the page end).
				const lo = avoid + row, hi = floor ? floor - row : ht - 3 * row;
				const fitW = ((w - 4 * row) / ((box.x1 - box.x0) * BLENDER_ASPECT)) * (box.y1 - box.y0); // 2 rows each side
				const skullH = Math.max(row, Math.min(SKULL_H * fh, hi - lo, fitW));
				const bottom = floor ? (lo + hi + skullH) / 2 : hi;
				const F = skullH / (box.y1 - box.y0); // the Blender frame's height on screen
				frameW = F * BLENDER_ASPECT;
				const frameTop = bottom - box.y1 * F;
				const frameLeft = w / 2 - ((box.x0 + box.x1) / 2) * frameW; // centred (mirroring keeps the centre)
				camera.aspect = BLENDER_ASPECT;
				camera.fov = vfov;
				camera.setViewOffset(frameW, F, -frameLeft, -frameTop, w, ht);
			}

			pose(p);
			loosen(hover && p >= 1);
			const k = h.current;
			// orbit: only while hovering the button with the animation landed; eases home otherwise
			const on = !still && hover && p >= 1;
			const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
			orbit += ((on ? (mirror ? 1 : -1) * ORBIT_SIGN * clamp1(aim[0]) * ORBIT : 0) - orbit) * 0.08;
			tilt += ((on ? ORBIT_Y_SIGN * clamp1(aim[1]) * ORBIT_Y : 0) - tilt) * 0.08;
			scene.updateMatrixWorld(true);
			front.getWorldPosition(pivot);
			qOrbit.setFromAxisAngle(up, orbit).multiply(qPitch.setFromAxisAngle(right, tilt));
			camera.position.copy(camPos0).sub(pivot).applyQuaternion(qOrbit).add(pivot);
			camera.quaternion.copy(qOrbit).multiply(camQuat0);
			camera.updateMatrixWorld(true);
			camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
			for (const n of Object.keys(lightNodes) as (keyof typeof lightNodes)[]) {
				lightNodes[n].getWorldQuaternion(q);
				tmp.set(0, 0, 1).applyQuaternion(q); // toward the light (a glTF sun shines along its -Z)
				lightView[n].copy(tmp).transformDirection(camera.matrixWorldInverse);
			}

			renderer.setRenderTarget(target);
			renderer.clear();
			pass.value = 0;
			renderer.render(scene, camera);
			renderer.setRenderTarget(maskTarget);
			renderer.clear();
			pass.value = 1;
			renderer.render(scene, camera);
			renderer.setRenderTarget(null);
			const s = (now - t0) / 1000;
			H.uRes.value.set(W, Hh);
			H.uCenter.value.set(center[0] * W, (1 - center[1]) * Hh);
			H.uPeriod.value = (1.5 + 0.5 * k) * u * (frameW / REF_W) * dpr;
			H.uPhase.value = still ? 0 : s * 0.25;
			H.uMode.value = DEBUG === 'light' ? 9 : DEBUG === 'mask' ? 10 : 0;
			const R = regions && !flat ? regions : [mode, mode, mode, mode];
			H.uReg.value.set(MODES[R[0]], MODES[R[1]], MODES[R[2]], MODES[R[3]]);
			H.uBlock.value = background === 'block' ? 1 : 0;
			H.uMirror.value = mirror ? 1 : 0;
			const px = (v: THREE.Vector2, f: [number, number]) => v.set(f[0] * W, (1 - f[1]) * Hh);
			px(H.uCore.value, print.core);
			px(H.uTip.value, print.tip);
			px(H.uDelta.value, print.delta);
			px(H.uBend.value, print.bend);
			H.uPrint.value = { loop: 0, whorl: 1, arch: 2 }[print.type];
			H.uTwist.value = print.twist;
			H.uFlat.value = flat ? 1 : 0;
			H.uPts.value.forEach((v: THREE.Vector3, i: number) => {
				const m = minutiae[i];
				v.set(m ? m[0] * W : 0, m ? (1 - m[1]) * Hh : 0, m ? m[2] : 0);
			});
			renderer.setRenderTarget(halfTarget);
			renderer.clear();
			renderer.render(post, postCam);
			// persistence into the next trail, then trail + glow to the screen
			fxQuad.material = persist;
			persist.uniforms.uOld.value = trail[0].texture;
			persist.uniforms.uDamp.value = still ? 0 : DAMP;
			renderer.setRenderTarget(trail[1]);
			renderer.render(fxScene, postCam);
			fxQuad.material = show;
			show.uniforms.uTrail.value = trail[1].texture;
			show.uniforms.uPx.value.set(dpr / W, dpr / Hh);
			renderer.setRenderTarget(null);
			renderer.clear();
			renderer.render(fxScene, postCam);
			trail.reverse();
			if (!still || p !== goal) raf = requestAnimationFrame(frame);
		};
		if (DEBUG === 'light') (window as any).__skull = { scrub: (v: number) => ((p = goal = v), kick()), state: () => ({ p, goal, duration, piv: scene.getObjectByName('skull_pivot')!.position.toArray(), back: scene.getObjectByName('skull_back_pivot')!.position.toArray() }) };
		kick = () => {
			if (!raf) {
				last = performance.now();
				raf = requestAnimationFrame(frame);
			}
		};
		const seen = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible && !release && pauseBackground) release = holdBackground();
			if (!visible && release) (release(), (release = null));
			kick();
		});
		seen.observe(canvas);
		const ro = new ResizeObserver(() => kick());
		ro.observe(canvas);
		onScroll(); // already at the bottom when it loaded
		return () => {
			seen.disconnect();
			ro.disconnect();
			removeEventListener('scroll', onScroll);
			onHover = () => {};
			cancelAnimationFrame(raf);
			release?.();
			for (const t of [target, maskTarget, halfTarget, ...trail]) t.dispose();
			renderer.dispose();
		};
	}
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	/* position: Polyspace styles every canvas as its fixed background; this one fills its stage */
	canvas { display: block; position: absolute; inset: 0; width: 100%; height: 100%; z-index: auto; background: none; }
</style>
