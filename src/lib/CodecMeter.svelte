<!-- CodecMeter.svelte: the codec's signal meter with the frequency set into it (Metal Gear Solid's radio).
     Eleven horizontal bars stacked bottom to top, all starting at the left edge and getting longer as they go up,
     along a gentle curve; the top few are full width. The frequency sits in the lower right corner, over the
     bars, which carry on behind it.
     The bars are drawn twice: dim (the scale), and lit on top. The lit copy is cut off from the top at the meter's
     level, whole bars at a time: the meter climbs UP as it gets louder.

     THE LEVEL moves like a real meter reading a real voice. Two parts, both from published figures:
     1 A VOICE (the input). Speech loudness rises and falls syllable by syllable; its rhythm peaks at 4–5 Hz, i.e.
       syllables of 125–250 ms (Houtgast & Steeneken's modulation spectrum; see the Greenberg review cited in
       REVIEW notes). So: syllables of 125–250 ms, each a quick rise, a vowel that sags, then a dip for the
       consonant (sometimes to silence); every second or third one stressed (louder); grouped into phrases of 1–3.5 s
       that get a little quieter toward their end, with a breath of 0.25–0.9 s between phrases. Never repeats.
     2 A METER (the needle). A peak programme meter (IEC 60268-10): it jumps up to a new peak within about 10 ms,
       and falls back slowly (the standard: 20 dB in 1.5 s; here 20 dB in 1 s). That lopsidedness is what a level meter looks like: it snaps up on
       each syllable and sinks between them, and drains away in a pause. Its scale is in decibels, 24 dB top to
       bottom (a PPM's marked range), so quiet syllables still show.
     It runs only while it is on screen. Reduced motion: it holds one level. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	let { value }: { value: string } = $props();
	const N = 11; // the game's meter has 9
	// THE BARS' LENGTHS, bottom bar first. All start at the left edge. The bottom bar is a fifth of the width, the top
	// bar the full width. From each bar to the next the length grows by a step, and each step is the one before it
	// times a constant ratio: the first step is almost nothing (a quarter column), so the outline the bar ends draw
	// leaves the bottom nearly vertical, then leans, then sweeps out to the full width. Steps that multiply always
	// grow, and grow smoothly; there is no rounding to make them jitter.
	//   cols: the meter's width in columns. FIRST: the first step, in columns.
	const FIRST = 0.25;
	const curve = (cols: number) => {
		const start = Math.round(cols * 0.2), span = cols - start;
		// the ratio r with FIRST · (1 + r + … + r^(N−2)) = span, by bisection
		let lo = 1.0001, hi = 4;
		for (let k = 0; k < 60; k++) {
			const r = (lo + hi) / 2;
			(FIRST * (r ** (N - 1) - 1)) / (r - 1) < span ? (lo = r) : (hi = r);
		}
		const out = [start];
		for (let j = 1; j < N; j++) out.push(out[j - 1] + FIRST * lo ** (j - 1));
		out[N - 1] = cols; // exactly full width
		return out.map((w) => +w.toFixed(3));
	};
	const wide = curve(32); // desktop: 32u
	const narrow = curve(20); // compact: 20u

	const RANGE = 24; // dB shown, top of the meter = 0 dB
	const RISE = 0.01; // s: the meter reaches a new peak in about this long
	const FALL = 20; // dB per second: the meter's fall-back. (The standard is 20 dB in 1.5 s = 13.3; a little quicker reads livelier here.)
	let lit: HTMLElement;
	let el: HTMLElement;

	// The bars' pitch and gap are set in whole SCREEN pixels. On a display scaled 125% or 150% (most Windows
	// laptops) a 3px gap is 3.75 or 4.5 screen pixels, and the browser then draws some gaps 3 and some 4: uneven.
	onMount(() => {
		const fit = () => {
			const row = parseFloat(getComputedStyle(el).getPropertyValue('--row')) || 24, dpr = devicePixelRatio || 1;
			el.style.setProperty('--pitch', `${Math.floor((row / 2) * dpr) / dpr}px`);
			el.style.setProperty('--gap', `${Math.max(1, Math.round(3 * dpr)) / dpr}px`);
		};
		fit();
		addEventListener('resize', fit);
		return () => removeEventListener('resize', fit);
	});

	onMount(() => {
		if (prefersReducedMotion.current) return;
		const rnd = (a: number, b: number) => a + Math.random() * (b - a);
		// the voice: where it is in a phrase / pause, and in a syllable
		let phraseLeft = 0, phraseLen = 1, pauseLeft = 0.3;
		let sylLeft = 0, sylLen = 0.2, sylPeak = -6, sylGap = 0.2, sylFloor = -30, sinceStress = 0;
		const voice = (dt: number) => {
			if (pauseLeft > 0) {
				pauseLeft -= dt;
				if (pauseLeft <= 0) (phraseLen = phraseLeft = rnd(1, 3.5)), (sylLeft = 0);
				return -60; // silence
			}
			phraseLeft -= dt;
			if (phraseLeft <= 0) return (pauseLeft = rnd(0.25, 0.9)), -60;
			if (sylLeft <= 0) {
				sylLen = sylLeft = rnd(0.125, 0.25);
				const stressed = ++sinceStress >= 2 && Math.random() < 0.75;
				if (stressed) sinceStress = 0;
				sylPeak = stressed ? rnd(-1, 1.5) : rnd(-10, -4); // stressed syllables reach the top of the scale (0 dB) or just past it
				sylGap = rnd(0.15, 0.3); // the consonant: the last part of the syllable
				sylFloor = Math.random() < 0.25 ? -60 : rnd(-26, -16); // a stop closes to silence, others only dip
			}
			sylLeft -= dt;
			const t = 1 - sylLeft / sylLen; // 0 → 1 through the syllable
			const decl = -2.5 * (1 - phraseLeft / phraseLen); // phrases get a little quieter toward their end
			if (t > 1 - sylGap) return sylFloor;
			const rise = Math.min(1, t / 0.2); // quick onset
			return sylPeak + decl - 14 * (1 - rise) - 3 * Math.max(0, (t - 0.2) / 0.8); // the vowel sags 3 dB
		};

		let level = -RANGE, last = performance.now(), raf = 0, shown = -1;
		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const x = voice(dt);
			if (x > level) level += (x - level) * (1 - Math.exp(-dt / (RISE / 3))); // up: almost at once
			else level = Math.max(x, level - FALL * dt, -RANGE); // down: at the meter's own slow rate
			const bars = Math.round(Math.max(0, 1 + level / RANGE) * N); // whole bars lit
			if (bars !== shown) (shown = bars), lit.style.setProperty('--lit', String(bars)); // CSS turns the count into a cut on a bar's edge
		};
		const seen = new IntersectionObserver(([e]) => {
			cancelAnimationFrame(raf);
			if (e.isIntersecting) (last = performance.now()), (raf = requestAnimationFrame(frame));
		});
		seen.observe(el);
		return () => (seen.disconnect(), cancelAnimationFrame(raf));
	});
</script>

<div class="meter" bind:this={el}>
	<div class="bars dim" aria-hidden="true">{#each wide as w, j}<i style="--w: {w}; --wc: {narrow[j]}"></i>{/each}</div>
	<div class="bars lit" aria-hidden="true" bind:this={lit}>{#each wide as w, j}<i style="--w: {w}; --wc: {narrow[j]}"></i>{/each}</div>
	<!-- Seven-segment digits, drawn twice in the same spot: every digit as an 8, dim (the display's unlit segments),
	     and the real readout over it. The point gets a little air each side, and the leading digit is a quarter
	     smaller than the rest (the game's radio does this), standing on the same baseline. -->
	{#snippet digits(text: string)}{#each text as ch, i}{#if ch === '.'}<span class="dot">.</span>{:else if i === 0}<span class="lead">{ch}</span>{:else}{ch}{/if}{/each}{/snippet}
	<p class="value">
		<span class="ghost" aria-hidden="true">{@render digits(value.replace(/\d/g, '8'))}</span>
		<span>{@render digits(value)}</span>
	</p>
</div>

<style>
	/* ON THE GRID. Everything here is whole columns (u) and half rows:
	     meter    --mw wide (32u; 20u on compact screens) × 5½ rows
	     bars     11, one per half row (each ½ row less a 3px gap); the first and last end on whole columns, the
	              rest follow a smooth curve between them (see THE BARS' LENGTHS in the script)
	     digits   the font's glyphs are exactly 1em tall and advance 0.816em, so at 2 rows they are 2 rows tall and
	              (with a hair of letter-spacing) 4u apart; the leading digit is ¾ size: 1½ rows, 3u; the point
	              takes 1u. The readout is 16u wide, flush with the meter's lower right corner. */
	/* --pitch: one bar plus its gap; --gap: the gap. Both are set by the script in whole screen pixels (the values
	   here are the fallback), so every gap is drawn the same. */
	.meter { --mw: calc(32 * var(--u)); --digit: calc(2 * var(--row)); --pitch: round(down, calc(var(--row) / 2), 1px); position: relative; width: var(--mw); height: calc(5.5 * var(--row)); }
	.bars { position: absolute; inset: 0; display: flex; flex-direction: column-reverse; align-items: flex-start; gap: var(--gap, 3px); }
	.bars i { flex: none; height: calc(var(--pitch) - var(--gap, 3px)); width: calc(var(--w) * var(--u)); background: var(--accent); }
	.dim { opacity: 0.22; }
	/* lit bars glow the way the headings do (app.css --halation): a tight saturated rim, then a soft bloom */
	/* the lit bars: cut off from the top at the level (set by the script above; this is the resting level) */
	/* --lit: how many bars are lit (set by the script; 6 at rest). The cut sits exactly on top of that bar. */
	.lit { --lit: 6; filter: drop-shadow(0 0 2px rgb(60 255 215 / 0.7)) drop-shadow(0 0 8px rgb(0 255 200 / 0.34)); clip-path: inset(calc(100% - var(--lit) * var(--pitch)) -40px -40px -40px); }
	/* the frequency: in the lower right corner, clear of the bars (the lower bars are shorter than where it starts) */
	.value {
		position: absolute;
		right: 0;
		bottom: 0;
		margin: 0;
		display: grid; /* both copies in one cell, exactly over each other */
		font: 400 var(--digit) / 1 'DSEG7', var(--font-tracked);
		letter-spacing: calc(4 * var(--u) - 0.816em); /* each digit advances exactly 4u (3u for the leading one) */
		/* the accent, with the headings' glow (app.css --halation) */
		color: var(--accent);
		text-shadow: var(--halation);
	}
	.value > span { grid-area: 1 / 1; white-space: nowrap; display: flex; align-items: baseline; justify-content: flex-end; }
	.ghost { opacity: 0.12; text-shadow: none; }
	.dot { width: var(--u); letter-spacing: 0; text-indent: calc(var(--u) / 2 - 0.09em); } /* the point: a 1u cell, its dot in the middle */
	.lead { font-size: 0.75em; letter-spacing: calc(3 * var(--u) - 0.816em); }
	@media (max-width: 1199px) {
		.meter { --mw: calc(20 * var(--u)); --digit: calc(1.5 * var(--row)); }
		.bars i { width: calc(var(--wc) * var(--u)); }
		/* 1½-row digits (36px) advance 29.4px on their own, which is 3½u: any tighter and they crush together */
		.value { letter-spacing: calc(3.5 * var(--u) - 0.816em); }
		.lead { letter-spacing: calc(2.625 * var(--u) - 0.816em); }
	}
</style>
