<!-- Polyspace.svelte -->
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import type { Unsubscriber } from 'svelte/store';
	import { browser } from '$app/environment'; // Import the browser utility

	import * as THREE from 'three';
	import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
	import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
	import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass.js';
	import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
	import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
	import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
	import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

	import { theme, polyspaceColors } from '$lib/theme';
	import { scrollStore } from '$lib/scrollStore';
	import { bgPaused, pixelRatio as budgetRatio } from '$lib/scene'; // (pixelRatio is a local name below)

	let scene: THREE.Scene;
	let camera: THREE.PerspectiveCamera;
	let orthoCamera: THREE.OrthographicCamera;

	const cameraDistance = 350;

	let renderer: THREE.WebGLRenderer;
	let container: HTMLElement;

	let polyGeo: THREE.TetrahedronGeometry;
	let polyMat: THREE.MeshPhysicalMaterial;
	let polyMesh: THREE.Mesh;

	let wireGeo: THREE.TetrahedronGeometry;
	let wireMat: THREE.LineBasicMaterial;
	let wireMesh: THREE.LineSegments;

	let coreGeo: THREE.DodecahedronGeometry;
	let coreMat: THREE.MeshPhysicalMaterial;
	let coreMesh: THREE.Mesh;

	let spaceRotator: THREE.Group;
	let coreRotator: THREE.Group;

	let mouseX = 0,
		mouseY = 0,
		scroll = 0;
	let targetMouseX = 0,
		targetMouseY = 0,
		targetScroll = 0;

	let idleRotation = 0;
	// The space's scroll angle: scrolling turns it, a page change doesn't. It follows how far the page has MOVED
	// (scrollY since the last frame), not where the page is, so the angle it has when you leave a page is the angle
	// the next page starts from. lastY is re-read after each navigation, so the jump back to the top isn't counted.
	// null until the first frame, which starts where the old rule did: distance to the page's bottom.
	let spaceAngle: number | null = null;
	let spaceTarget = 0;
	let lastY = 0;
	// BIO: Brad's magnetism line art (his drawing app's field maths; see the kit's README) drawn on the tetrahedron's
	// four faces, on some pages only (BIO_PAGES). The space's faces are otherwise empty.
	// THE FIELD IS THE TRUE ONE FOR THE TETRAHEDRON'S SURFACE, not a flat pattern pasted on each face.
	// A regular tetrahedron unrolls onto the plane without gaps: roll it over its edges and its faces tile the plane
	// in a triangular grid, where every grid point is one of its corners and every grid edge one of its edges. So a
	// field that lives on the surface is, unrolled, the field of a whole grid of poles: each pole on the tetrahedron
	// repeated at every place it lands. Seen from one face, the poles beyond its own are its neighbours' poles,
	// unrolled flat. With them in the sum the lines run straight through each edge and only bend with the surface.
	// (Summing a face's own six poles alone and mirroring it into its neighbours made the lines fold at the edges.)
	// Poles: a positive one at every corner (M lines in the unrolled plane; a corner of the tetrahedron has only half
	// a turn of surface round it, so M / 2 of them are on the solid) and a negative one, M / 2, at the middle of every
	// face. They cancel: 4 corners × M / 2 = 4 faces × M / 2. The grid is gathered out to REACH edge-lengths from
	// the face's middle, whole faces at a time, so it cancels exactly and every face gets the same pattern.
	// Flow lines leave the corners and gather into the middle of each face; rings cross them at right angles and
	// travel slowly along the flow (ringOffset). The edges carry no poles: lines cross them freely.
	// (To compare with the earlier layout, negative poles at the edge middles, M / 3 each: add ?poles=edges.)
	// It GROWS: when one of its pages opens the pattern spreads out from the corners (uGrow 0 → 1), and it draws
	// back when the page is left. On those pages the tetrahedron's own edge lines fade out while it is up.
	//   to tune: BIO_OPACITY (line strength), M_WIDE (lines per corner pole: a whole number and a multiple of 6, so
	//   that its halves and thirds are whole too), LINE (line width in screen pixels: the same hairline near and far, like the tetrahedron's own edges),
	//   SHARE (the most of a gap a line may fill where lines crowd), DRIFT (ring travel, loops per second).
	const WIRE_OPACITY = 0.42; // the tetrahedron's edge lines, everywhere but on a BIO page
	const BIO_PAGES: string[] = []; // off for now (Dec 2026); was ['/appointments']
	const BIO_OPACITY = 0.2;
	const M_WIDE = 24, LINE = 1.25, SHARE = 0.35, DRIFT = 0.12;
	// compact screens (phones, tablets): half the lines and rings, and fainter. The same pattern drawn at full count
	// on a small screen is too busy, and text boxes have no glass there, so words sit straight on it.
	const M_COMPACT = 12, BIO_OPACITY_COMPACT = 0.13;
	const REACH = 1.6; // how far out the unrolled grid is gathered, in edge lengths (to the middles of whole faces)
	// SHELLS: a second pattern, the same poles taken in three dimensions. In 3D a pole's potential is m / r (in the
	// flat kit it is m · ln r), and the surfaces where the summed potential is constant are closed shells nested
	// round the poles: the 3D counterpart of the flat pattern's rings. What is drawn is where those shells cut the
	// tetrahedron's faces. Poles: +1 at the four corners, −1 at the six edge middles, in space (not per face).
	// SHELL_SCALE: shells per unit of potential (more = closer together).
	// Which pattern shows: add ?bio=shells or ?bio=both to the address to compare; no parameter = the flat pattern.
	const SHELL_SCALE = 4200;
	let bioTarget = 0; // 1 on a BIO page
	let bioGrow = 0;
	let bioMat: THREE.ShaderMaterial;
	let bioMesh: THREE.Mesh;
	afterNavigate((nav) => {
		lastY = window.scrollY;
		const path = nav.to?.url.pathname ?? location.pathname;
		bioTarget = BIO_PAGES.some((p) => path === p || path.startsWith(p + '/')) ? 1 : 0;
	});

	let unsubscribeScroll: Unsubscriber;
	let unsubscribePaused: Unsubscriber | undefined;
	let handleMouseMove: (event: MouseEvent) => void;
	let handleTouchMove: (event: TouchEvent) => void;
	let handleResize: (event: UIEvent) => void;

	const ease = (target: number, current: number) => {
		const easeFactor = 0.08;
		return current + (target - current) * easeFactor;
	};

	onMount(() => {
		if (browser) {
			const currentThemeKey = $theme as keyof typeof polyspaceColors;
			const { background, foreground } = polyspaceColors[currentThemeKey];

			scene = new THREE.Scene();

			camera = new THREE.PerspectiveCamera(137, window.innerWidth / window.innerHeight, 1, 2048);
			camera.position.set(0, 0, cameraDistance);

			orthoCamera = new THREE.OrthographicCamera(
				window.innerWidth / -2,
				window.innerWidth / 2,
				window.innerHeight / 2,
				window.innerHeight / -2,
				1,
				1000
			);
			orthoCamera.position.set(0, 0, cameraDistance);
			orthoCamera.lookAt(0, 0, 0);

			// Lights
			// const ambientLight = new THREE.AmbientLight(0xebebeb, 0); // White light, 50% intensity
			// scene.add(ambientLight);
			// ambientLight.layers.enable(1);

			const directionalLight = new THREE.DirectionalLight(0xebebeb, 0.33);
			directionalLight.position.set(-0.5, -1.25, 0); // Adjust position as needed
			scene.add(directionalLight);
			directionalLight.layers.enable(1);

			const directionalLight2 = new THREE.DirectionalLight(0xebebeb, 0.33);
			directionalLight2.position.set(1, 0.2, 0); // Adjust position as needed
			scene.add(directionalLight2);
			directionalLight2.layers.enable(1);

			const directionalLight3 = new THREE.DirectionalLight(0xebebeb, 0.33);
			directionalLight3.position.set(0, 0, 1); // Adjust position as needed
			scene.add(directionalLight3);

			directionalLight3.layers.enable(1);

			const directionalLight4 = new THREE.DirectionalLight(0xebebeb, 0.33);
			directionalLight4.position.set(-1, 1, 0); // Adjust position as needed
			scene.add(directionalLight4);

			directionalLight4.layers.enable(1);
			// render and post-processing

			renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
			// Checking each shader for errors makes the page wait for the GPU to finish compiling it (it froze taps for
			// ~¼ s on phones). Unchecked, compiling runs alongside. Still checked in development, where errors show.
			renderer.debug.checkShaderErrors = import.meta.env.DEV;
			// resolution: the screen's own on desktop, capped on touch devices (scene.ts)
			const pixelBudget = () => budgetRatio(innerWidth, innerHeight);
			renderer.setPixelRatio(pixelBudget());
			renderer.setSize(window.innerWidth, window.innerHeight);
			renderer.autoClear = true;
			container.appendChild(renderer.domElement);

			// Vector-monitor finish: a slight bloom. Bloom needs an opaque frame, so the scene gets the page's own
			// background (the canvas already paints it).
			// ponytail: no phosphor trail or corner dots here (Nov 2026). The trail averaged recent frames, so the shape
			// lagged ~2 frames behind scroll and mouse, and with bloom it missed 100 Hz at 3440×1440 (the skull keeps
			// its trail). The dots didn't read as beam dwell among the site's other, dotless lines.
			scene.background = new THREE.Color(background);
			const composer = new EffectComposer(renderer);
			composer.addPass(new RenderPass(scene, camera));
			composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.5, 0.05)); // strength, radius, threshold
			composer.addPass(new FilmPass(0.23, false));
			const fxaaPass = new ShaderPass(FXAAShader);
			const pixelRatio = renderer.getPixelRatio();
			fxaaPass.material.uniforms['resolution'].value.set(
				1 / (window.innerWidth * pixelRatio),
				1 / (window.innerHeight * pixelRatio)
			);
			composer.addPass(fxaaPass);
			composer.addPass(new OutputPass());



			// #######  #######  #######
			// ##       ##       ##   ##
			// ##   ##  ######   ##   ##
			// ##   ##  ##       ##   ##
			// #######  #######  #######


			
			polyGeo = new THREE.TetrahedronGeometry(1024, 0);
			polyMat = new THREE.MeshPhysicalMaterial({
				color: background,
				transparent: true,
				opacity: 0.12,
				side: THREE.BackSide
			});
			polyMesh = new THREE.Mesh(polyGeo, polyMat);

			wireGeo = new THREE.TetrahedronGeometry(1024, 0);
			const edgesGeometry = new THREE.EdgesGeometry(wireGeo);
			wireMat = new THREE.LineBasicMaterial({
				transparent: true,
				opacity: WIRE_OPACITY,
				depthTest: false,
				fog: false
			});
			wireMesh = new THREE.LineSegments(edgesGeometry, wireMat);
			wireMesh.renderOrder = 1;

			function getVmin() {
				return Math.min(window.innerWidth, window.innerHeight);
			}
			const vmin = getVmin();

			coreGeo = new THREE.TetrahedronGeometry(
				Math.min(window.innerWidth, window.innerHeight) * 0.07,
				3
			);
			coreMat = new THREE.MeshPhysicalMaterial({
				transparent: true,
				metalness: 0.23, // Adjust metalness and roughness as needed
				roughness: 0.42
			});
			coreMesh = new THREE.Mesh(coreGeo, coreMat);
			coreMesh.renderOrder = 3;
			coreMesh.layers.set(1);

			// harmonograph: moved to $lib/Harmonograph.svelte (Nov 2026)

			// BIO: the magnetism faces (see BIO above)
			{
				const R = 1024 / Math.sqrt(3);
				const V = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(([x, y, z]) => new THREE.Vector3(x * R, y * R, z * R));
				const FR = V[0].distanceTo(V[1]) / Math.sqrt(3); // a face's corners are this far from its middle
				// each face in its own flat coordinates: middle at 0, corners at 90°, 210°, 330°
				const flat = [90, 210, 330].map((d) => [FR * Math.cos((d * Math.PI) / 180), FR * Math.sin((d * Math.PI) / 180)]);
				// the ten poles in space, for the shells: xyz and charge
				const poles3: THREE.Vector4[] = V.map((c) => new THREE.Vector4(c.x, c.y, c.z, 1));
				for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++) { const mid = V[a].clone().lerp(V[c], 0.5); poles3.push(new THREE.Vector4(mid.x, mid.y, mid.z, -1)); }
				// the unrolled grid of poles, in a face's flat coordinates (middle of the face at 0, a corner straight up)
				const EDGE = V[0].distanceTo(V[1]);
				const grid: THREE.Vector3[] = []; // x, y, charge
				const a1 = [EDGE, 0], a2 = [EDGE / 2, (EDGE * Math.sqrt(3)) / 2];
				const compact = window.innerWidth < 1200; // the site's one layout breakpoint (app.css); read once, at load
				const M = compact ? M_COMPACT : M_WIDE;
				// The grid is gathered one whole triangle (one unrolled face) at a time, every triangle whose middle is
				// within REACH. A triangle brings its own share of each pole on it: a sixth of each corner pole (six
				// triangles meet at a grid point), all of its face-middle pole, or half of each edge-middle pole. Each
				// triangle's shares cancel, so the whole window cancels exactly (no stray lines running off), and it
				// is the same all round the face. M is a multiple of 6, so every share is a whole number.
				const edges = new URLSearchParams(location.search).get('poles') === 'edges';
				const charge = new Map<string, [number, number, number]>();
				const add = (x: number, y: number, m: number) => {
					const key = `${Math.round(x)},${Math.round(y)}`, c = charge.get(key);
					c ? (c[2] += m) : charge.set(key, [x, y, m]);
				};
				for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
					const px = i * a1[0] + j * a2[0], py = FR + i * a1[1] + j * a2[1];
					const A = [px, py], B = [px + a1[0], py + a1[1]], C = [px + a2[0], py + a2[1]], D = [px + a1[0] + a2[0], py + a1[1] + a2[1]];
					for (const tri of [[A, B, C], [B, D, C]]) { // the triangle pointing up from this grid point, and the one pointing down
						const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
						if (Math.hypot(cx, cy) > REACH * EDGE) continue;
						for (const [x, y] of tri) add(x, y, M / 6);
						if (edges) for (let k = 0; k < 3; k++) add((tri[k][0] + tri[(k + 1) % 3][0]) / 2, (tri[k][1] + tri[(k + 1) % 3][1]) / 2, -M / 6);
						else add(cx, cy, -M / 2);
					}
				}
				for (const [x, y, m] of charge.values()) if (m) grid.push(new THREE.Vector3(x, y, m));
				if (grid.length > 128) grid.length = 128; // the shader's array is sized to the list; this only guards a huge REACH
				const mode = { shells: 1, both: 2 }[new URLSearchParams(location.search).get('bio') ?? ''] ?? 0;
				const pos: number[] = [], uv: number[] = [];
				for (const f of [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]) f.forEach((vi, k) => (pos.push(V[vi].x, V[vi].y, V[vi].z), uv.push(...flat[k])));
				const bioGeo = new THREE.BufferGeometry();
				bioGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
				bioGeo.setAttribute('aP', new THREE.Float32BufferAttribute(uv, 2));
				bioMat = new THREE.ShaderMaterial({
					transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
					uniforms: { uGrow: { value: 0 }, uRing: { value: 0 }, uColor: { value: new THREE.Color(foreground) }, uOpacity: { value: compact ? BIO_OPACITY_COMPACT : BIO_OPACITY }, uR: { value: FR }, uM: { value: M }, uLine: { value: LINE }, uShare: { value: SHARE }, uPoles: { value: poles3 }, uShell: { value: SHELL_SCALE }, uMode: { value: mode }, uGrid: { value: grid } },
					defines: { GRID: grid.length },
					vertexShader: 'attribute vec2 aP; varying vec2 vP; varying vec3 vPos; void main() { vP = aP; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
					// The field maths is the kit's (magnetism.js FRAG): psi is the flow phase, v the ring phase, g the field.
					// The line test is the kit's too (distance to the nearest line = q / pace), taken one step further for a
					// slanted surface: see ink() below.
					fragmentShader: `
						uniform float uGrow, uRing, uOpacity, uR, uM, uLine, uShare, uShell; uniform int uMode; uniform vec4 uPoles[10]; uniform vec3 uGrid[GRID]; uniform vec3 uColor; varying vec2 vP; varying vec3 vPos;
						const float TAU = 6.28318530718;
						// One set of lines: a line wherever \`phase\` is whole. grad: how fast the phase changes across the face
						// (per face unit). The face is seen at a slant, so that is turned into phase per SCREEN pixel, through
						// how the face's coordinates change from one pixel to the next (dFdx, dFdy). q / that = the distance to
						// the line's middle in screen pixels, in whatever direction the line runs. So every line is uLine pixels
						// wide on screen, on a face seen square-on or edge-on alike: the same as the tetrahedron's own edges.
						float ink(float phase, vec2 grad) {
							float f = fract(phase), q = min(f, 1. - f);
							float perPx = max(length(vec2(dot(grad, dFdx(vP)), dot(grad, dFdy(vP)))), 1e-6); // phase per pixel
							float w = min(uShare / perPx, uLine); // px; thinner where lines crowd closer than that
							return clamp(.5 - (q / perPx - w * .5), 0., 1.);
						}
						void main() {
							vec2 g = vec2(0.); float psi = 0., v = 0., corner2 = 1e20;
							for (int i = 0; i < GRID; i++) { // the unrolled grid of poles (see THE FIELD above)
								vec2 d = vP - uGrid[i].xy; float m = uGrid[i].z;
								float r2 = max(dot(d, d), 1e-6);
								psi += m * atan(d.y, d.x); v += m * .5 * log(r2); g += m * d / r2;
							}
							for (int i = 0; i < 3; i++) { // how far this point is from the face's nearest corner (for the growth)
								float a = TAU * float(i) / 3. + TAU / 4.;
								vec2 d = vP - uR * vec2(cos(a), sin(a));
								corner2 = min(corner2, dot(d, d));
							}
							// the ring phase v changes along g; the flow phase psi changes square to it, at the same rate
							float k = uMode == 1 ? 0. : max(ink(psi / TAU, vec2(-g.y, g.x) / TAU), ink(v / TAU + uRing, g / TAU)); // flow lines and rings
							if (uMode > 0) {
								// shells: the 3D potential, sum of m / r, at this point of the face. It has no jumps, so its
								// change per screen pixel can be read straight off the screen (dFdx, dFdy).
								float phi = 0.;
								for (int i = 0; i < 10; i++) phi += uPoles[i].w / max(distance(vPos, uPoles[i].xyz), 1.);
								float ph = phi * uShell + uRing, f = fract(ph), q = min(f, 1. - f);
								float perPx = max(length(vec2(dFdx(ph), dFdy(ph))), 1e-6);
								float w = min(uShare / perPx, uLine);
								k = max(k, clamp(.5 - (q / perPx - w * .5), 0., 1.));
							}
							// growth: the pattern is drawn out to a front that spreads from the corners
							float reach = sqrt(corner2) / uR;
							k *= smoothstep(uGrow * 1.25, uGrow * 1.25 - .12, reach);
							if (k < .004) discard;
							gl_FragColor = vec4(uColor, uOpacity * k);
						}`
				});
				bioMesh = new THREE.Mesh(bioGeo, bioMat);
				bioMesh.renderOrder = 1;
				bioMesh.visible = false;
			}

			spaceRotator = new THREE.Group();
			coreRotator = new THREE.Group();
			spaceRotator.add(polyMesh);
			spaceRotator.add(wireMesh);
			spaceRotator.add(bioMesh);
			scene.add(spaceRotator);
			scene.add(coreRotator);

			//
			//
			// handle user inputs (more animation)
			//
			//


			handleMouseMove = (event: MouseEvent) => {
				targetMouseX = event.clientX - window.innerWidth / 2;
				targetMouseY = event.clientY - window.innerHeight / 2;
			};

			handleTouchMove = (event: TouchEvent) => {
				if (event.touches.length > 0) {
					targetMouseX = event.touches[0].clientX - window.innerWidth / 2;
					targetMouseY = event.touches[0].clientY - window.innerHeight / 2;
				}
			};

			handleResize = (event: UIEvent) => {
				camera.aspect = window.innerWidth / window.innerHeight;
				camera.updateProjectionMatrix();
				renderer.setPixelRatio(pixelBudget());
				renderer.setSize(window.innerWidth, window.innerHeight);

				composer.setPixelRatio(renderer.getPixelRatio());
				composer.setSize(window.innerWidth, window.innerHeight);
				const pixelRatio = renderer.getPixelRatio();
				fxaaPass.material.uniforms['resolution'].value.set(
					1 / (window.innerWidth * pixelRatio),
					1 / (window.innerHeight * pixelRatio)
				);
			};

			//
			//
			// Animation
			//
			//

			// Create a CubeCamera
			// const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(1024 * 2); // Adjust size for performance vs quality
			// const cubeCamera = new THREE.CubeCamera(0.1, 2000, cubeRenderTarget);
			// cubeCamera.position.set(0, 0, 0);
			// scene.add(cubeCamera);

			// polyMat.envMap = cubeRenderTarget.texture;

			// function updateEnvironmentMap() {
			// 	polyMesh.visible = false;
			// 	coreMesh.visible = false;

			// 	renderer.setRenderTarget(cubeRenderTarget);
			// 	renderer.clear();
			// 	cubeCamera.update(renderer, scene);
			// 	renderer.setRenderTarget(null);

			// 	const reflectiveMaterial = polyMesh.material as THREE.MeshPhysicalMaterial;
			// 	reflectiveMaterial.envMap = cubeRenderTarget.texture;
			// 	reflectiveMaterial.needsUpdate = true;
			// 	polyMesh.visible = true;
			// 	wireMesh.visible = true;
			// 	coreMesh.visible = true;
			// }

			// function updateButtonPosition() {
			// 	const vector = new THREE.Vector3();
			// 	const canvasBounds = renderer.domElement.getBoundingClientRect();

			// 	// Convert 3D position to screen space
			// 	coreMesh.updateMatrixWorld();
			// 	vector.setFromMatrixPosition(coreMesh.matrixWorld);
			// 	vector.project(orthoCamera);

			// 	vector.x = (vector.x * 0.5 + 0.5) * canvasBounds.width + canvasBounds.left;
			// 	vector.y = -(vector.y * 0.5 - 0.5) * canvasBounds.height + canvasBounds.top;

			// 	// Update HTML button position
			// 	const button = document.querySelector('.answer button');
			// 	if (button instanceof HTMLElement) {
			// 		const buttonWidth = button.offsetWidth;
			// 		const buttonHeight = button.offsetHeight;
			// 		button.style.position = 'absolute';
			// 		button.style.left = `${vector.x - buttonWidth / 2}px`; // Center horizontally
			// 		button.style.top = `${vector.y - buttonHeight / 2}px`; // Center vertically
			// 		button.style.border = '2px solid red';
			// 	}
			// }

			const update = () => {
				mouseX = ease(targetMouseX, mouseX);
				mouseY = ease(targetMouseY, mouseY);
				targetScroll = window.scrollY; // read each frame (no window.onscroll, which would clobber other handlers)
				scroll = ease(targetScroll, scroll);
				const maxScroll = document.body.scrollHeight - window.innerHeight;
				const invertedScroll = maxScroll - scroll;
				const normalizedScroll = Math.max(0, Math.min(1, invertedScroll / maxScroll)); // converts range to 0-1

				// Use the normalized scroll value to determine the rotation
				const scrollRotation = normalizedScroll * Math.PI * 2; // Full rotation at the top

				const mouseQuaternion = new THREE.Quaternion().multiplyQuaternions(
					new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 2, 1), mouseX * 0.0003),
					new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), mouseY * 0.0006)
				);
				// The space turns as the page scrolls (see spaceAngle above): 0.002 rad per px, eased.
				const y = window.scrollY;
				if (spaceAngle === null) ((spaceAngle = spaceTarget = (maxScroll - y) * 0.002), (lastY = y));
				spaceTarget -= (y - lastY) * 0.002;
				lastY = y;
				spaceAngle = ease(spaceTarget, spaceAngle);
				const scrollQuaternionForSpace = new THREE.Quaternion().setFromAxisAngle(
					new THREE.Vector3(-1, 0, 0),
					spaceAngle
				);
				const scrollQuaternionForCore = new THREE.Quaternion().setFromAxisAngle(
					new THREE.Vector3(1, 1, -1),
					scrollRotation
				);
				spaceRotator.quaternion.multiplyQuaternions(mouseQuaternion, scrollQuaternionForSpace); // default 0 rotation at scrolltop, rotated at bottom
				coreRotator.quaternion.multiplyQuaternions(mouseQuaternion, scrollQuaternionForCore); // 0 rotation at Bottom, rotated at scrolltop (for correct orientation when at bottom)

				const rotationIncrement = 0.0004; // Adjust this value for subtleness

				idleRotation += rotationIncrement; // Increment total rotation
				const incrementalQuaternionX = new THREE.Quaternion().setFromAxisAngle(
					new THREE.Vector3(1, 0, 0),
					idleRotation
				);
				spaceRotator.quaternion.multiply(incrementalQuaternionX);
				coreRotator.quaternion.multiply(incrementalQuaternionX);

				// BIO spreads toward its page's state, out and back at the same speed (a couple of seconds), in the space's own
				// line colour; its rings drift
				bioGrow += (bioTarget - bioGrow) * 0.02;
				bioMat.uniforms.uGrow.value = bioGrow;
				bioMat.uniforms.uRing.value = (performance.now() / 1000) * DRIFT % 1;
				bioMat.uniforms.uColor.value.copy(wireMat.color);
				bioMesh.visible = bioGrow > 0.004;
				// On a BIO page the tetrahedron's own edge lines fade out as the pattern grows in (and back as it
				// leaves): the pattern's lines bunch along the edges and draw the structure by themselves.
				wireMat.opacity = WIRE_OPACITY * (1 - bioGrow);
				wireMesh.visible = wireMat.opacity > 0.004;
			};

			let paused = false; // another 3D scene is on screen ($lib/scene.ts)
			unsubscribePaused = bgPaused.subscribe((v) => (paused = v));

			const animate = () => {
				requestAnimationFrame(animate);
				if (paused) return;
				// updateEnvironmentMap();
				// updateButtonPosition();

				update();

				// Render the scene with the perspective camera
				renderer.autoClear = true; // Ensure the renderer clears the previous frame
				camera.layers.set(0); // Use the perspective camera for layer 0
				composer.render(); // Render everything except the core mesh

				// Clear the depth buffer, then render only the core with the orthographic camera
				renderer.autoClear = false; // Do not clear the color buffer
				renderer.clearDepth(); // Clear depth to ensure the core mesh is rendered on top
				// orthoCamera.layers.set(1); // Use the orthographic camera for layer 1 (core mesh)
				// renderer.render(scene, orthoCamera); // Render only the core mesh
			};

			unsubscribeScroll = scrollStore.subscribe(($scrollstore) => {
				const { distanceToBottom } = $scrollStore;
				const fadeDistance = window.innerHeight / 2; // Distance over which the fade-in effect occurs

				// Calculate opacity based on distance to bottom
				let opacityMax = 0.23;
				let opacityControl = Math.max(opacityMax - distanceToBottom / fadeDistance, 0);

				if (coreMesh.material instanceof THREE.MeshPhysicalMaterial) {
					coreMesh.material.opacity = opacityControl;
				}
			});
			window.addEventListener('resize', handleResize);
			document.addEventListener('mousemove', handleMouseMove);
			document.addEventListener('touchmove', handleTouchMove);
			updateScene($theme as keyof typeof polyspaceColors);

			// Started in pieces, not one block: the set-up above, then the scene's shaders, built by the GPU alongside
			// the page (compileAsync), then the first frame. As one block (~0.6 s on a phone) a tap that landed in it
			// waited for all of it. After updateScene: the fog it sets is part of the shaders.
			renderer.compileAsync(scene, camera).then(() => requestAnimationFrame(animate));
		}
	});

	//Cleanup
	onDestroy(() => {
		if (unsubscribeScroll) {
			unsubscribeScroll();
		}
		unsubscribePaused?.();
		if (browser) {
			window.removeEventListener('resize', () => {});
			document.removeEventListener('mousemove', handleMouseMove);
			document.removeEventListener('touchmove', handleTouchMove);
		}
	});

	function updateScene(currentThemeKey: keyof typeof polyspaceColors) {
		console.log('w10: Updating scene for', currentThemeKey, 'theme');
		const { background, foreground } = polyspaceColors[currentThemeKey];
		if (scene && polyMat && wireMat) {
			scene.fog = new THREE.Fog(foreground, 100, 4096);
			polyMat.color.set(background);
			wireMat.color.set(foreground);
			coreMat.color.set(foreground);
		}
	}

	$: if ($theme) {
		updateScene($theme as keyof typeof polyspaceColors);
	}
</script>

<div bind:this={container} id="polyspace" aria-hidden="true"></div>

<style>
	/* only Polyspace's own canvas (other canvases on the page sit in their own layouts) */
	#polyspace :global(canvas) {
		background-color: var(--bg-color);
		position: fixed;
		top: 0;
		left: 0;
		z-index: -1;
	}
</style>
