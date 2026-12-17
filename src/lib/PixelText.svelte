<!-- PixelText.svelte: the h3 style. Body type (Duospace 16) drawn at its native 16px with its own anti-aliasing,
     then pixel-scaled ×2 (32px on screen, 2 rows per line), the way DOS-era graphics modes doubled a font.
     Same scale on every screen: when space is tight it wraps onto more lines, it never shrinks.
     The real text stays in the element for screen readers and search; the canvas is decoration.
     mono: snap to 1-bit pixels for the hard DOS look. (Tried for the Altoma h1/h2: too delicate, dropped.) -->
<script lang="ts">
	let {
		text,
		tag = 'h3',
		scale = 2,
		mono = false,
		bold = false
	}: { text: string; tag?: string; scale?: number; mono?: boolean; bold?: boolean } = $props();

	let el: HTMLElement;
	let canvas: HTMLCanvasElement;

	function lines(ctx: CanvasRenderingContext2D, max: number) {
		const out: string[] = [];
		for (const word of text.split(/\s+/)) {
			const last = out.at(-1);
			if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= max) out[out.length - 1] = `${last} ${word}`;
			else out.push(word);
		}
		return out;
	}

	async function draw() {
		await document.fonts.ready;
		const cs = getComputedStyle(el);
		const u = parseFloat(cs.getPropertyValue('--u')) || 9.6;
		const row = parseFloat(cs.getPropertyValue('--row')) || 24;
		// wrap width: the 60u text box's inner width, or less if the section is narrower (not the box itself: it hugs us)
		const box = (el.closest('section')?.clientWidth || 60 * u) - 4 * u;
		const ctx = canvas.getContext('2d')!;
		const font = `${bold ? 700 : 400} 16px ${cs.getPropertyValue('--font')}`;
		ctx.font = font;
		const rows = lines(ctx, Math.min(box, 56 * u) / scale);
		const lh = row; // one body line (24px) per source line → `scale` rows on screen
		canvas.width = Math.ceil(Math.max(...rows.map((r) => ctx.measureText(r).width)));
		canvas.height = lh * rows.length;
		ctx.font = font;
		ctx.textBaseline = 'middle';
		ctx.fillStyle = cs.color;
		rows.forEach((r, i) => ctx.fillText(r, 0, lh * i + lh / 2));
		if (mono) {
			const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
			for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] >= 128 ? 255 : 0;
			ctx.putImageData(img, 0, 0);
		}
		canvas.style.width = `${canvas.width * scale}px`;
		canvas.style.height = `${canvas.height * scale}px`;
	}

	$effect(() => {
		void [text, scale, mono, bold];
		draw();
		const ro = new ResizeObserver(() => draw());
		ro.observe(el.closest('section') ?? document.body);
		return () => ro.disconnect();
	});
</script>

<svelte:element this={tag} class="px" bind:this={el}>
	<span class="sr">{text}</span>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
</svelte:element>

<style>
	.px { margin: 0; font: inherit; line-height: 0; }
	/* position: Polyspace styles every canvas as its fixed background; this one sits in the flow */
	canvas { display: block; position: static; inset: auto; z-index: auto; background: none; image-rendering: pixelated; }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
