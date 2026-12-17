<!-- Gallery.svelte: the portfolio wall. Brick (Pinterest-style) via native CSS columns: no JS layout.
     Columns = the Recent work wall's count + 2 (by the gallery's own width):
       < 560px 2 · ≥ 560 4 · ≥ 880 6 · ≥ 1200 7 · ≥ 2100 8 · ≥ 2800 9   (≈ 235px bricks at 1920, Pinterest's pin width)
     Items flow down each column, then across. Each brick is a reticle target.
     `grid`: a short set shown in its given order instead (left to right, row by row), as even 6:7 tiles, the home
     wall's shape: 2 columns · ≥ 560 3 · ≥ 880 6. Used for the featured set and each genre's preview.

     OPENED: a photo opens in a native <dialog> as a feed: the photos one under another, each as large as the screen
     allows, scrolled freely (the browser's own scrolling, no snapping, no script moving photos).
     `feed` is the list it scrolls through (default: the photos shown); a genre's preview and its "Show all" wall
     pass the same list, so both open the one feed. The photo that was clicked forms out of characters, and on
     closing the photo on screen breaks back into them (characters(), the page transition's look).
     Esc, [ CLOSE ] or a click beside a photo closes it. -->
<script lang="ts">
	type Img = { src: string; thumb: string; large: string; label: string; w: number; h: number }; // thumb: the brick, large: opened
	let { images, grid = false, feed = images }: { images: Img[]; grid?: boolean; feed?: Img[] } = $props();

	let dialog: HTMLDialogElement;
	let scroller: HTMLDivElement | undefined = $state();
	let start: number | null = $state(null); // index in `feed` of the photo that was clicked; null = closed
	let at = $state(0); // the photo on screen now

	const IN = 520; // ms: characters → photo
	const OUT = 300; // ms: photo → characters → the wall
	const RAMP = ' .:-=+~*#%@&$'; // dark → light (the page transition's glyphs, in order of weight)
	const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	const quarters = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 4) / 4; // steps, like a terminal redrawing

	function show(img: Img) {
		start = at = Math.max(0, feed.indexOf(img));
		dialog.showModal();
	}

	/** The photos on screen in the feed now (usually the one in view and a slice of its neighbours). */
	function onScreen(): number[] {
		if (!scroller) return [];
		const top = scroller.scrollTop, bottom = top + scroller.clientHeight;
		return [...scroller.children].flatMap((f, i) => ((f as HTMLElement).offsetTop < bottom && (f as HTMLElement).offsetTop + (f as HTMLElement).offsetHeight > top ? [i] : []));
	}
	const fig = (i: number) => scroller!.children[i] as HTMLElement;

	// once the feed is drawn: jump to the clicked photo, and form every photo on screen out of characters
	$effect(() => {
		if (start === null || !scroller) return;
		fig(start).scrollIntoView({ block: 'center', behavior: 'instant' });
		scroller.focus(); // arrow keys, Page Up/Down and Space scroll the feed
		if (still()) return;
		for (const i of onScreen()) {
			fig(i).querySelector('img')!.style.opacity = '0'; // hidden before the first paint: no flash of the photo ahead of its characters
			characters(fig(i), feed[i], false);
		}
	});

	// closing: every photo on screen breaks back into characters, then the dialog closes
	let closing = false;
	function close() {
		if (closing) return;
		const shown = onScreen();
		if (!shown.length || still()) return dialog.close();
		closing = true;
		shown.forEach((i, k) =>
			characters(fig(i), feed[i], true, k ? undefined : () => {
				dialog.close();
				dialog.style.opacity = '';
				closing = false;
			})
		);
	}

	/** The photo as characters on the grid: one per cell, a heavier glyph where the photo is lighter.
	    In (out = false): they fill in at random, then step away as the photo comes up under them.
	    Out: the same, backwards and faster, and the dark screen behind steps away with them.
	    Reads the small copy, which the wall has already loaded. */
	function characters(fig: HTMLElement, img: Img, out: boolean, done?: () => void) {
		const canvas = fig.querySelector('canvas')!, photo = fig.querySelector('img')!;
		const src = new Image();
		src.onload = () => {
			const box = photo.getBoundingClientRect(), cs = getComputedStyle(fig), dpr = devicePixelRatio;
			const ctx = canvas.getContext('2d')!;
			canvas.style.width = box.width + 'px';
			canvas.style.height = box.height + 'px';
			canvas.width = box.width * dpr;
			canvas.height = box.height * dpr;
			ctx.scale(dpr, dpr);
			ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
			ctx.textBaseline = 'top';
			ctx.fillStyle = cs.getPropertyValue('--accent') || '#8fe3d0';
			const u = ctx.measureText('0').width, row = parseFloat(cs.lineHeight);
			const cols = Math.ceil(box.width / u), rows = Math.ceil(box.height / row);
			// the photo, one pixel per cell
			const small = Object.assign(document.createElement('canvas'), { width: cols, height: rows }).getContext('2d')!;
			small.drawImage(src, 0, 0, cols, rows);
			const px = small.getImageData(0, 0, cols, rows).data;
			const cells = Array.from({ length: cols * rows }, (_, i) => ({ light: (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.6 + px[i * 4 + 2] * 0.1) / 255, when: Math.random() * 0.5 }));
			const t0 = performance.now();
			const frame = (now: number) => {
				const p = (now - t0) / (out ? OUT : IN);
				if (p >= 1 || start === null) {
					if (!out) photo.style.opacity = '';
					canvas.width = canvas.height = 0;
					canvas.style.width = canvas.style.height = '';
					return done?.();
				}
				const t = out ? 1 - p : p; // 0 = nothing, ½ = all characters, 1 = the photo
				const lift = quarters((t - 0.5) * 2);
				photo.style.opacity = String(lift);
				if (out) dialog.style.opacity = String(quarters(t * 2.5));
				ctx.clearRect(0, 0, box.width, box.height);
				for (let i = 0; i < cells.length; i++) {
					const c = cells[i];
					if (t < c.when) continue;
					// a little churn: each character drifts a step up or down the ramp from frame to frame
					const k = Math.round(c.light * (RAMP.length - 1) + (Math.random() - 0.5) * 2);
					const ch = RAMP[Math.min(RAMP.length - 1, Math.max(0, k))];
					if (ch === ' ') continue;
					ctx.globalAlpha = (1 - lift) * (0.35 + 0.65 * c.light);
					ctx.fillText(ch, (i % cols) * u, Math.floor(i / cols) * row);
				}
				requestAnimationFrame(frame);
			};
			requestAnimationFrame(frame);
		};
		src.src = img.thumb;
	}

	// which photo the counter names: the last one whose top has passed the middle of the feed
	function onscroll() {
		if (!scroller) return;
		const mid = scroller.scrollTop + scroller.clientHeight / 2;
		let i = 0;
		while (i + 1 < scroller.children.length && (scroller.children[i + 1] as HTMLElement).offsetTop <= mid) i++;
		at = i;
	}
</script>

<div class="gallery"><ul class="bricks" class:grid>
	{#each images as img (img.src)}
		<li data-tgt={img.label}>
			<button onclick={() => show(img)} aria-label="Open {img.label}">
				<img src={img.thumb} width={img.w} height={img.h} alt="Tattoo by B.E. Wooten, {img.label}"
					loading="lazy" decoding="async" />
			</button>
		</li>
	{/each}
</ul></div>

<dialog bind:this={dialog} onclose={() => (start = null)} oncancel={(e) => (e.preventDefault(), close())}>
	{#if start !== null}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (focusable so the keyboard scrolls it) -->
		<div class="feed" bind:this={scroller} {onscroll} tabindex="0" role="group" aria-label="Photos">
			{#each feed as img (img.src)}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Esc and [ CLOSE ] close it) -->
				<figure onclick={(e) => e.target === e.currentTarget && close()}>
					<!-- the small copy shows at once, under the large one while it loads -->
					<img src={img.large} width={img.w} height={img.h} alt="Tattoo by B.E. Wooten, {img.label}" loading="lazy"
						style="--ratio: {img.w / img.h}; background-image: url('{encodeURI(img.thumb)}')" />
					<canvas aria-hidden="true"></canvas>
				</figure>
			{/each}
		</div>
		<p class="bar">
			<span class="code">{String(at + 1).padStart(3, '0')} / {String(feed.length).padStart(3, '0')} · {feed[at]?.label}</span>
			<button onclick={close}>[ CLOSE ]</button>
		</p>
	{/if}
</dialog>

<style>
	.gallery { container-type: inline-size; }
	.bricks {
		columns: 2;
		column-gap: var(--u);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li { break-inside: avoid; margin-bottom: var(--u); }
	.bricks button { all: unset; display: block; cursor: zoom-in; }
	.bricks img { display: block; width: 100%; height: auto; }

	@container (min-width: 560px) { .bricks { columns: 4; } }
	@container (min-width: 880px) { .bricks { columns: 6; } }
	@container (min-width: 1200px) { .bricks { columns: 7; } }
	@container (min-width: 2100px) { .bricks { columns: 8; } }
	@container (min-width: 2800px) { .bricks { columns: 9; } }

	.grid { columns: auto; display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--u); }
	.grid li { margin: 0; }
	.grid img { aspect-ratio: 6 / 7; object-fit: cover; }
	@container (min-width: 560px) { .grid { columns: auto; grid-template-columns: repeat(3, 1fr); } }
	@container (min-width: 880px) { .grid { columns: auto; grid-template-columns: repeat(6, 1fr); } }

	/* OPENED: the dialog fills the screen; the feed scrolls inside it, above a 2-row bar */
	dialog {
		width: 100vw;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: rgb(11 13 13 / 0.9);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
		color: var(--text);
		overflow: hidden;
	}
	.feed {
		position: relative; /* the photos' offsetTop is measured from here */
		height: calc(100% - 2 * var(--row));
		overflow-y: auto;
		overscroll-behavior: contain; /* the page behind does not scroll at the feed's ends */
		scrollbar-width: none;
		outline: none;
	}
	/* one row between photos, and above the first and below the last */
	figure { margin: 0; padding: var(--row) var(--u) 0; display: grid; justify-items: center; align-items: center; cursor: zoom-out; }
	figure:last-child { padding-bottom: var(--row); }
	/* photo and characters share the one cell; the script sizes the canvas to the photo's box */
	figure img, canvas { grid-area: 1 / 1; }
	figure img {
		/* as large as fits the feed (its height less a row above and below) at the photo's own shape (--ratio); sized
		   before it loads, so the small copy behind it and the characters have the right box from the first frame */
		display: block;
		width: min(100%, (100dvh - 4 * var(--row)) * var(--ratio));
		height: auto;
		aspect-ratio: var(--ratio);
		background: center / cover no-repeat;
		cursor: default;
	}
	canvas { width: 0; height: 0; pointer-events: none; }
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		height: calc(2 * var(--row));
		margin: 0;
		padding: 0 calc(2 * var(--u));
		text-transform: uppercase;
	}
	.bar button { all: unset; color: var(--accent); cursor: pointer; line-height: calc(2 * var(--row)); padding: 0 var(--u); }
	.code { color: var(--dim); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
</style>
