<!-- Dither.svelte: one SVG filter, defined once (in +layout). Apply with class="dither" on any img, video or block.
     Same recipe as the Figma shader on the hero: Bayer 16×16, 8 levels, mono tinted --accent, 2px cells.
       luminance → + (bayer − ½) / 8 → 8 discrete levels → × teal
     No WebGL: it runs on the compositor like any CSS filter, so it never competes with Polyspace.
     For transitions/selection later: toggle the class, or animate the feComposite k4 (the brightness threshold). -->
<script lang="ts">
	// 16×16 Bayer matrix, each cell 2×2 px (a 32×32 tile). Generated once, 212 bytes.
	const BAYER =
		'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAAAAABWESUoAAAAZUlEQVR42u3SIQ6DAAADwBtBYHATGB7BHxCYuYklyx6A5AUNT9lL9rUZFMnAzUCTpqlpmqYX4i3GRZ8rX9hB+THb4n7CJDrxS//RoRUvUYubWPuj7FCJQTTiIUrRi6u4n3842h++QzqCrzqzUd8AAAAASUVORK5CYII=';
	const L = 8; // levels
	const steps = Array.from({ length: L }, (_, i) => +(i / (L - 1)).toFixed(4)).join(' ');

	// COLOURS COME FROM THE DESIGN SYSTEM. An SVG filter can't read CSS variables, so on mount this reads --accent
	// and --bg from app.css and writes them into the filters as numbers. Change a token there and the dither and the
	// codec portraits follow. (The values below are the same tokens, for the first paint before scripts run.)
	import { onMount } from 'svelte';
	type RGB = [number, number, number]; // 0–1
	let accent: RGB = $state([0x8f / 255, 0xe3 / 255, 0xd0 / 255]);
	let ground: RGB = $state([0x0b / 255, 0x0d / 255, 0x0d / 255]);

	const parse = (css: string): RGB | null => {
		const m = css.trim().match(/^#([0-9a-f]{6})$/i);
		return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255) as RGB : null;
	};
	// the accent's hue at a given saturation and lightness (HSL): the portraits' mid-tone is derived, not a token
	function shade([r, g, b]: RGB, s: number, l: number): RGB {
		const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
		const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
		const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h % 2) - 1)), m = l - c / 2;
		const [R, G, B] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
		return [R + m, G + m, B + m];
	}
	onMount(() => {
		const cs = getComputedStyle(document.documentElement);
		accent = parse(cs.getPropertyValue('--accent')) ?? accent;
		ground = parse(cs.getPropertyValue('--bg')) ?? ground;
	});

	const [r, g, b] = $derived(accent.map((v) => +v.toFixed(4)));
	// #codec's ramp: --bg → the accent's hue, deep and saturated (71%, 31% light) → --accent
	const mid = $derived(shade(accent, 0.71, 0.31));
	const ramp = $derived([0, 1, 2].map((i) => [ground[i], mid[i], accent[i]].map((v) => v.toFixed(3)).join(' ')));
</script>

<svg width="0" height="0" aria-hidden="true" style="position: absolute">
	<filter id="dither" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
		<!-- luminance (Rec. 709) into all three channels -->
		<feColorMatrix type="matrix" result="lum"
			values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0" />
		<feImage href={BAYER} x="0" y="0" width="32" height="32" preserveAspectRatio="none" result="cell" />
		<feTile in="cell" result="bayer" />
		<!-- lum + (bayer − ½) / L -->
		<feComposite in="lum" in2="bayer" operator="arithmetic" k1="0" k2="1" k3={1 / L} k4={-0.5 / L} result="nudged" />
		<feComponentTransfer in="nudged" result="q">
			<feFuncR type="discrete" tableValues={steps} />
			<feFuncG type="discrete" tableValues={steps} />
			<feFuncB type="discrete" tableValues={steps} />
		</feComponentTransfer>
		<!-- mono, tinted teal -->
		<feColorMatrix in="q" type="matrix" values="{r} 0 0 0 0  0 {g} 0 0 0  0 0 {b} 0 0  0 0 0 1 0" />
	</filter>

	<!-- #codec: the same dither, coloured for the codec portraits (CodecFace.svelte) by a tone curve instead of a
	     flat tint. Each level of grey maps to a colour on a three-point ramp, built from the design tokens (script):
	       black → --bg (so shadows sit in the page),
	       mid   → the accent's hue, deep and saturated (so mid-tones are not grey),
	       white → --accent itself (so the lit side of the face is the colour of the text beside it). -->
	<filter id="codec" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
		<feColorMatrix type="matrix" result="lum"
			values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0" />
		<feImage href={BAYER} x="0" y="0" width="32" height="32" preserveAspectRatio="none" result="cell" />
		<feTile in="cell" result="bayer" />
		<feComposite in="lum" in2="bayer" operator="arithmetic" k1="0" k2="1" k3={1 / L} k4={-0.5 / L} result="nudged" />
		<feComponentTransfer in="nudged" result="q">
			<feFuncR type="discrete" tableValues={steps} />
			<feFuncG type="discrete" tableValues={steps} />
			<feFuncB type="discrete" tableValues={steps} />
		</feComponentTransfer>
		<feComponentTransfer in="q">
			<feFuncR type="table" tableValues={ramp[0]} />
			<feFuncG type="table" tableValues={ramp[1]} />
			<feFuncB type="table" tableValues={ramp[2]} />
		</feComponentTransfer>
	</filter>
</svg>
