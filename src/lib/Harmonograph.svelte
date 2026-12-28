<!-- Harmonograph.svelte: Brad's 3D harmonograph (moved out of Polyspace, Nov 2026), as a standalone piece to place
     anywhere: a text-free interstitial, or decoration between sections (CLAUDE.md "Key visuals").
     Same pendulums and tube as the original. Fills its parent; renders only while on screen; slow idle turn that
     follows the pointer a little. Colour = --accent. Reduced motion: a still frame. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	let { opacity = 0.6 }: { opacity?: number } = $props();

	let canvas: HTMLCanvasElement;

	type Pendulum = { frequency: number; amplitude: number; phase: number; damping: number };

	onMount(() => {
		let dispose = () => {};
		const near = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				near.disconnect();
				start().then((d) => (dispose = d));
			},
			{ rootMargin: '0px 0px 50% 0px' }
		);
		near.observe(canvas);
		return () => {
			near.disconnect();
			dispose();
		};
	});

	async function start() {
		const THREE = await import('three');
		const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
		renderer.setClearColor(0x000000, 0);
		renderer.debug.checkShaderErrors = import.meta.env.DEV; // see Polyspace.svelte
		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(35, 1, 1, 4000);
		camera.position.set(0, 0, 900);

		const R = 60; // the original scaled with the viewport (vmin × 0.066); fixed here, the camera frames it
		const pendulums: Pendulum[] = [
			{ frequency: 3, amplitude: Math.PI / 2.3, phase: 0, damping: 0.005 }, // rotary
			{ frequency: 3, amplitude: R * 2.25, phase: Math.PI / 2, damping: 0.009 }, // x
			{ frequency: 9, amplitude: R * 2.25, phase: Math.PI / 2, damping: 0.002 }, // y
			{ frequency: 6, amplitude: R * 2.25, phase: Math.PI / 2, damping: 0.007 } // z
		];
		const points: InstanceType<typeof THREE.Vector3>[] = [];
		const duration = 96, steps = 50000;
		for (let i = 0; i < steps; i++) {
			const t = (duration / steps) * i;
			const [p0, p1, p2, p3] = pendulums;
			const th = p0.amplitude * Math.exp(-p0.damping * t) * Math.cos(p0.frequency * t + p0.phase);
			const x = p1.amplitude * Math.exp(-p1.damping * t) * Math.cos(p1.frequency * t + p1.phase);
			const y = p2.amplitude * Math.exp(-p2.damping * t) * Math.sin(p2.frequency * t + p2.phase);
			const z = p3.amplitude * Math.exp(-p3.damping * t) * Math.sin(p3.frequency * t + p3.phase);
			const xz = x * Math.cos(th) - y * Math.sin(th);
			const yz = x * Math.sin(th) + y * Math.cos(th);
			const xy = xz * Math.cos(th) + z * Math.sin(th);
			const zy = z * Math.cos(th) - xz * Math.sin(th);
			points.push(new THREE.Vector3(xy, yz * Math.cos(th) - zy * Math.sin(th), zy * Math.sin(th) + yz * Math.cos(th)));
		}
		const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 1024 * 32, 0.5, 8, false);
		const cs = getComputedStyle(canvas);
		const mat = new THREE.MeshPhysicalMaterial({
			color: cs.getPropertyValue('--accent').trim() || '#8fe3d0',
			transparent: true,
			opacity,
			metalness: 0.23,
			roughness: 0.42
		});
		const mesh = new THREE.Mesh(geo, mat);
		scene.add(mesh);
		for (const [x, y, z] of [[-0.5, -1.25, 0], [1, 0.2, 0], [0, 0, 1], [-1, 1, 0]]) {
			const l = new THREE.DirectionalLight(0xebebeb, 0.6);
			l.position.set(x, y, z);
			scene.add(l);
		}

		let px = 0, py = 0, tx = 0, ty = 0, raf = 0, visible = false;
		const t0 = performance.now();
		const onMove = (e: PointerEvent) => {
			tx = e.clientX / innerWidth - 0.5;
			ty = e.clientY / innerHeight - 0.5;
		};
		addEventListener('pointermove', onMove, { passive: true });

		const frame = (now: number) => {
			raf = 0;
			if (!visible) return;
			const w = canvas.clientWidth, h = canvas.clientHeight;
			const dpr = Math.min(devicePixelRatio, 2);
			if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
				renderer.setPixelRatio(dpr);
				renderer.setSize(w, h, false);
				camera.aspect = w / h;
				camera.updateProjectionMatrix();
			}
			const still = prefersReducedMotion.current;
			px += (tx - px) * 0.05;
			py += (ty - py) * 0.05;
			const s = (now - t0) / 1000;
			mesh.rotation.set((still ? 0 : s * 0.05) + py * 0.6, px * 0.8, 0);
			renderer.render(scene, camera);
			if (!still) raf = requestAnimationFrame(frame);
		};
		const seen = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible && !raf) raf = requestAnimationFrame(frame);
		});
		seen.observe(canvas);
		return () => {
			seen.disconnect();
			removeEventListener('pointermove', onMove);
			cancelAnimationFrame(raf);
			geo.dispose();
			mat.dispose();
			renderer.dispose();
		};
	}
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas { display: block; position: absolute; inset: 0; width: 100%; height: 100%; z-index: auto; background: none; }
</style>
