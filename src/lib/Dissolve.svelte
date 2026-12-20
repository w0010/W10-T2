<!-- Dissolve.svelte: the page-change transition. Mounted once, in the layout.
     Leaving a page, its content breaks up into characters; those characters give way to the next page's
     characters; and those resolve into the next page. What changes with the page takes part: the page content
     (the layout's .frame) and the scroll box's moving parts (its section labels, traces, ruler and position
     marker). What doesn't change stays put: the header, the status box and the 3D background, which reads as the
     constant behind the pages. Everything that takes part fades on one value, --dissolve (set on <html>; read in
     +layout and Tape.svelte).

     GRID   The screen is a grid of character cells (1u × 1 row, the site's own grid). scan() asks, for each
            cell, what is under its centre: a text box, a picture, or nothing. Cells over content get a glyph
            (light glyphs for text, heavy for pictures), drawn on one canvas over the page; cells over nothing
            stay empty, so the characters take the shape of the page.
            The characters never stand still: they keep changing and brightening in drifting patches, including
            through the short wait while the browser builds the next page.
     FIELD  What decides WHEN a cell changes is not chance per cell but a field over the screen: large, soft,
            wandering blobs and bands, the look of a reaction-diffusion (Turing) pattern. It is the sum of a few
            plane waves of one wavelength (LAMBDA) in random directions, each travelling slowly, so the pattern
            drifts and reshapes while the transition runs. A threshold sweeps through the field, so change
            spreads as fronts that grow out of the pattern's low ground, never all at once. A little per-cell
            chance roughens the fronts' edges. Every page change rolls a new pattern.
     STAGES (each cell compares the field to a rising front)
            OUT, before the page changes: front A turns content into the old page's characters, while the content
              steps down to nothing. The navigation waits for this (onNavigate).
            IN, after it: front B turns the old page's characters into the new page's (the shapes hand over
              along the pattern, no pop); front C, trailing B, clears the new characters while the content
              steps up.
            LOAD, the first page of a visit: the page stands as characters and front C clears them, the same
              way a page change ends. The content is held invisible until then by a line in app.html (which
              also lets it show after 4 s if this component never starts).
            MENU (compact screens): opening the menu plays OUT and holds, the characters dimmed and roiling
              behind the menu. Closing it clears them back into the page. Choosing a page skips OUT (the
              characters are already up) and goes straight to IN: the menu is the held middle of a page change.
     Steps, not smooth fades: opacity moves in quarters, like a terminal redrawing.
     Reduced motion: no transition, and nothing is held back. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { onNavigate, afterNavigate } from '$app/navigation';
	import { prefersReducedMotion } from 'svelte/motion';
	import { menuHeld } from './dissolve';

	const OUT = 260; // ms: content → characters
	const IN = 650; // ms: old characters → new characters → content
	const LOAD = 550; // ms, first load: characters → content
	const CLOSE = 180; // ms, closing the menu: characters → content
	const DIM = 0.4; // the characters' brightness behind the open menu (1 = as in a page change)
	const LAMBDA = 260; // px: the field's wavelength (the size of its blobs and bands)
	const DRIFT = 0.0022; // rad per ms: how fast the waves travel
	const GRAIN = 0.14; // how much per-cell chance roughens a front's edge (0 = smooth fronts)
	const GLYPHS = { text: '.:-=+~', image: '*#%@&$' };

	type Cell = { x: number; y: number; kind: 'text' | 'image'; r: number; g: string };
	type Wave = { kx: number; ky: number; phase: number; speed: number };
	let canvas: HTMLCanvasElement;
	let cells: Cell[] = []; // the page on screen
	let old: Cell[] = []; // the page just left
	let waves: Wave[] = [];
	let running = false; // an OUT has played and its IN is owed
	let arriving = false; // an IN is playing
	let menu = false; // the menu is open and the characters are held behind it
	let level = 1; // the characters' brightness (DIM behind the menu)

	const pick = (kind: Cell['kind']) => GLYPHS[kind][Math.floor(Math.random() * GLYPHS[kind].length)];
	const ramp = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
	const quarters = (v: number) => String(Math.round(Math.min(1, Math.max(0, v)) * 4) / 4);
	const fade = (v: number | null) =>
		v === null ? document.documentElement.style.removeProperty('--dissolve') : document.documentElement.style.setProperty('--dissolve', quarters(v));

	function roll() {
		waves = Array.from({ length: 7 }, () => {
			const dir = Math.random() * Math.PI * 2;
			const k = ((2 * Math.PI) / LAMBDA) * (0.85 + Math.random() * 0.3);
			return { kx: Math.cos(dir) * k, ky: Math.sin(dir) * k, phase: Math.random() * Math.PI * 2, speed: (Math.random() - 0.5) * 2 * DRIFT };
		});
	}
	/** The field at a cell, 0–1 and spread fairly evenly over that range, plus the cell's grain. */
	function field(c: Cell, ms: number) {
		let s = 0;
		for (const w of waves) s += Math.cos(w.kx * c.x + w.ky * c.y + w.phase + w.speed * ms);
		return 0.5 + 0.5 * Math.tanh(s / 2) + (c.r - 0.5) * GRAIN; // 7 unit waves: spread ≈ 1.9
	}

	/** One cell per character position on screen that has page content under it. */
	function scan(): Cell[] {
		const cs = getComputedStyle(document.documentElement);
		const u = parseFloat(cs.getPropertyValue('--u')) || 9.6;
		const row = parseFloat(cs.getPropertyValue('--row')) || 24;
		const dpr = devicePixelRatio || 1;
		if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) {
			canvas.width = Math.round(innerWidth * dpr);
			canvas.height = Math.round(innerHeight * dpr);
		}
		const ctx = canvas.getContext('2d')!;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'center';
		ctx.fillStyle = cs.getPropertyValue('--accent') || '#8fe3d0';
		// Mark the cells each piece of content covers, from its box on screen. One read of the layout for the whole
		// page (asking the browser what is under every cell took ~200 ms and froze the transition twice).
		// Text first, pictures after, so a picture inside a text box wins its cells.
		const cols = Math.ceil(innerWidth / u), rows = Math.ceil(innerHeight / row);
		const grid = new Uint8Array(cols * rows); // 0 nothing, 1 text, 2 picture
		const mark = (selector: string, kind: 1 | 2) => {
			for (const el of document.querySelectorAll(selector)) {
				const r = el.getBoundingClientRect();
				if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
				if (arriving && el.closest('#hero > .figure')) continue; // shown at once on first load (app.css)
				// a cell is covered when its centre is inside the box
				const c0 = Math.max(0, Math.ceil(r.left / u - 0.5)), c1 = Math.min(cols - 1, Math.floor(r.right / u - 0.5));
				const r0 = Math.max(0, Math.ceil(r.top / row - 0.5)), r1 = Math.min(rows - 1, Math.floor(r.bottom / row - 0.5));
				for (let j = r0; j <= r1; j++) grid.fill(kind, j * cols + c0, j * cols + c1 + 1);
			}
		};
		// page content, and the scroll box's moving parts (its status box doesn't change, so it isn't here)
		const arriving = document.documentElement.classList.contains('arriving');
		mark('main .block, main li, main p, main h1, main h2, main dl, main details, main a, main button, .tape .index li button, .tape .marker, .tape .scale', 1);
		mark('main img, main video, main canvas, main figure', 2);
		const found: Cell[] = [];
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const k = grid[j * cols + i];
				if (!k) continue;
				const kind = k === 2 ? 'image' : 'text';
				found.push({ x: (i + 0.5) * u, y: (j + 0.5) * row, kind, r: Math.random(), g: pick(kind) });
			}
		}
		return found;
	}

	/** Draws the cells of each set that pass its test (the test gets the cell and the field there).
	    The characters roil: a few re-roll each frame, and their brightness follows the drifting field, so bright
	    patches wander across them for as long as they are on screen. */
	function draw(sets: [Cell[], (c: Cell, f: number) => boolean][], now = performance.now()) {
		const ctx = canvas.getContext('2d')!;
		ctx.clearRect(0, 0, innerWidth, innerHeight);
		for (const [set, shown] of sets) {
			for (const c of set) {
				const f = field(c, now);
				if (!shown(c, f)) continue;
				if (Math.random() < 0.12) c.g = pick(c.kind); // it computes
				ctx.globalAlpha = level * (c.kind === 'image' ? 0.85 : 0.5) * (0.45 + 0.55 * Math.min(1, Math.max(0, f)));
				ctx.fillText(c.g, c.x, c.y);
			}
		}
	}

	// Between OUT and IN the browser builds the next page. The characters keep roiling through that wait instead
	// of standing still (a frame can only be drawn when the browser is free, so a long block still shows as a pause).
	let holding = false;
	function hold() {
		holding = true;
		const loop = (now: number) => {
			if (!holding) return;
			draw([[cells, () => true]], now);
			requestAnimationFrame(loop);
		};
		requestAnimationFrame(loop);
	}

	const play = (ms: number, each: (t: number, now: number) => void) =>
		new Promise<void>((done) => {
			const t0 = performance.now();
			const step = (now: number) => {
				const t = Math.min(1, (now - t0) / ms);
				each(t, now);
				t < 1 ? requestAnimationFrame(step) : done();
			};
			requestAnimationFrame(step);
		});

	onMount(async () => {
		(window as any).__dissolved = true; // tells app.html's safety timer that this has taken over
		if (prefersReducedMotion.current) return fade(null), document.documentElement.classList.remove('arriving');
		roll();
		cells = scan();
		await play(LOAD, (t, now) => {
			const c = ramp(t, 0.15, 1) * (1 + GRAIN) - GRAIN / 2;
			fade(ramp(t, 0.25, 0.95));
			draw([[cells, (_, f) => f >= c]], now);
		});
		draw([]);
		fade(null);
		document.documentElement.classList.remove('arriving');
	});

	onMount(() =>
		menuHeld.subscribe(async (open) => {
			if (prefersReducedMotion.current || open === menu) return;
			menu = open;
			if (open) {
				roll();
				cells = scan();
				await play(OUT, (t, now) => {
					fade(1 - t * 1.2);
					level = 1 - (1 - DIM) * t;
					draw([[cells, (_, f) => f < t * (1 + GRAIN)]], now);
				});
				if (menu) hold();
			} else if (!running && !arriving) {
				// closed without going anywhere: back to the page
				holding = false;
				await play(CLOSE, (t, now) => {
					fade(ramp(t, 0, 0.8));
					draw([[cells, (_, f) => f >= t * (1 + GRAIN) - GRAIN / 2]], now);
				});
				draw([]);
				fade(null);
				level = 1;
			}
		})
	);

	onNavigate(async (nav) => {
		if (prefersReducedMotion.current || !nav.to || nav.to.url.pathname === nav.from?.url.pathname) return;
		if (menu) return void (running = true); // chosen from the menu: the characters are already up and held
		roll();
		cells = scan();
		running = true;
		await play(OUT, (t, now) => {
			fade(1 - t * 1.2);
			const a = t * (1 + GRAIN); // front A: reaches every cell by the end
			draw([[cells, (_, f) => f < a]], now);
		});
		hold();
	});

	afterNavigate(async () => {
		if (!running) return;
		running = false;
		arriving = true;
		await tick();
		await new Promise(requestAnimationFrame); // the tape has re-measured the new page by now
		const next = scan(); // the new page's shape
		holding = false;
		old = cells;
		cells = next;
		await play(IN, (t, now) => {
			level += (1 - level) * 0.2; // up from the menu's dim, if it came from there
			const b = ramp(t, 0, 0.6) * (1 + GRAIN) - GRAIN / 2; // front B: old characters → new characters
			const c = ramp(t, 0.35, 1) * (1 + GRAIN) - GRAIN / 2; // front C, behind it: new characters → content
			fade(ramp(t, 0.4, 0.95));
			draw([
				[old, (_, f) => f >= b],
				[cells, (_, f) => f < b && f >= c]
			], now);
		});
		draw([]);
		old = [];
		fade(null);
		level = 1;
		arriving = false;
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	/* over the page content, under the falloff, tape and header (the chrome doesn't dissolve) */
	canvas { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 60; pointer-events: none; }
</style>
