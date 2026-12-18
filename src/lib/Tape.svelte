<!-- Tape.svelte: the right-hand instrument (desktop only). Fixed; hangs under the header band's right wing,
     just inside the right side rule (which is its spine).
     · Status box (Status.svelte).
     · Index: one label per `main section[data-tag]`, read from the page, so reordering sections just works.
     · Trace: each label is wired to its section's tag (Section.svelte). One rule covers every phase, so nothing snaps:
         label y = clamp(tag y − D, its dock slot, its bottom-stack slot)      D = 4 rows
         trace   = tag's right end → left along the tag row → 45° up → along the label row to the label;
                   drawn fraction = (tag y − label y) / D, measured from the tag end.
       Off screen below: the label waits in the bottom stack and its trace runs off the bottom ("into the abyss").
       Approach: the label rides with its section, trace rigid and fully drawn.
       The label takes the highlight as soon as its tag enters the screen (the incoming section).
       Ceiling: the label docks; the tag keeps rising and the trace retracts into it.
       At rest (a label was clicked) the tag sits exactly on the label's row, so the trace is zero.
       Each label keeps one lane for life (lowest label innermost, +1u per label up), so traces never cross or jump.
     · HOVER (over the ruler or the position marker, not the labels: a label must stay under the pointer that is
       about to click it): the tape compresses (and expands back on leave): ticks squeeze from the real scale to the whole page on
       the same track, the scroll offset unwinds, labels glide to their section's rest %, traces fade. One tween.
       The marker never moves between modes. Click a label, or drag the marker.
     · PHONES/TABLETS (< 1200px): one label, held in the row just under the header, lit: a one-line readout of
       where you are. A section's own tag (Section.svelte draws it as the same chip there) scrolls in with its
       section like any heading, natively: nothing that moves with the page is placed by script, because touch
       scrolling runs ahead of scripts and a scripted label trails and jitters. When a tag reaches the row under
       the header, this label takes its name, in the same spot, and the tag is hidden (data-docked on its section).
       The header's own row is the site title's (Header.svelte), which never moves. No status box (it's in the menu), no traces, no hover; the ruler is
       ticks only, on the right rule.  -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { afterNavigate } from '$app/navigation';
	import Status from './Status.svelte';

	// ty0: tag centre (document px); tx: tag's right end (viewport px)
	// n: the section's number on the page (its tag's number), which the index label repeats
	type Sec = { el: HTMLElement; n: number; tag: string; ty0: number; tx: number };

	let status: HTMLElement;
	let tapeEl: HTMLElement;
	let secs: Sec[] = $state([]);
	let y = $state(0);
	let H = $state(0);
	let max = $state(1);
	let u = $state(9.6);
	let row = $state(24);
	let left = $state(0); // tape's left edge, viewport px
	let statusBottom = $state(0);
	let top = $state(0); // 000% and the first dock slot, viewport px (centre line)
	let end = $state(0); // 100% (and the desktop's last stack slot)
	let D = $state(0); // how far a label leads its tag
	let narrow = $state(false); // < 1200px: the scroll box
	let hover = $state(false);
	// 0 = idle (real scale, scrolls with the page) → 1 = overview (whole page on the track). One value drives the
	// tick spacing, the scroll offset, the label positions and the trace fade, so the tape compresses as one piece.
	const mode = new Tween(0, { duration: 300, easing: cubicOut });
	let dragging = $state(false);
	// Touch screens (the compact layout, and a large tablet on the desktop layout): the position chip and the ruler's
	// ticks move with the scroll itself (a CSS scroll-driven animation, run by the browser in step with touch
	// scrolling) instead of being placed by script on every scroll event, which trails behind and looks choppy.
	// Browsers without it keep the scripted positions. A touch screen has no hover, so the ruler never compresses there.
	let native = $state(false);
	let touch = $state(false);
	const ride = $derived((narrow || touch) && native);

	function measure() {
		const cs = getComputedStyle(document.documentElement);
		u = parseFloat(cs.getPropertyValue('--u')) || u;
		row = parseFloat(cs.getPropertyValue('--row')) || row;
		H = innerHeight;
		max = Math.max(1, document.documentElement.scrollHeight - H);
		left = tapeEl.getBoundingClientRect().left;
		// The differences between the tape and the scroll box: where the track runs, how far labels lead, and how
		// they stack (see reel).
		//   tape:       status box + 1 row … 1 row above the footer; labels lead their tags by 4 rows (the traces)
		//   scroll box: header + ½ row … ½ row above the (fixed) footer, mirrored; labels sit on their tags
		narrow = innerWidth < 1200;
		const headH = document.querySelector('header')?.getBoundingClientRect().height ?? 2 * row;
		const footTop = H - (document.querySelector('footer')?.getBoundingClientRect().height ?? 2 * row);
		const pad = narrow ? row / 2 : row;
		statusBottom = narrow ? headH : status.getBoundingClientRect().bottom;
		top = statusBottom + pad;
		end = footTop - pad;
		D = narrow ? 0 : 4 * row;
		// Minor sections (Section's `minor`, e.g. portfolio years) get no label on the desktop tape. The scroll box
		// keeps them: there the label stands in for the hidden tag.
		secs = [...document.querySelectorAll<HTMLElement>('main section[data-tag]')]
			.map((el, n) => {
				const t = el.querySelector<HTMLElement>('.tag');
				const r = (t ?? el).getBoundingClientRect();
				return { el, n, tag: el.dataset.tag ?? '', ty0: (t ? r.top + r.height / 2 : r.top) + scrollY, tx: t ? r.right : r.left };
			})
			// A page's first section (00) gets no label, here or on the section itself: at the top of a page the header
			// and the page's own title already say where you are. The index starts at 01.
			.filter((s) => s.n > 0 && (narrow || !s.el.hasAttribute('data-minor')));
	}

	const N = $derived(secs.length);
	const track = $derived(end - top);
	const step = $derived((max + track) / 100);
	const pct = $derived(Math.round((100 * y) / max));
	// narrow: the row labels hold in, just under the header (= --dock there), label centre. The header's own row
	// belongs to the site title, which never moves.
	const headRow = $derived(top);
	const dock = (i: number) => (narrow ? headRow : top + i * row);
	const stack = (i: number) => Math.max(dock(i), end - (N - 1 - i) * row);
	const rest = (i: number) => Math.min(max, Math.max(0, secs[i].ty0 - dock(i))); // scroll that puts the tag on its dock row

	const tagY = $derived(secs.map((s) => s.ty0 - y));
	// narrow: only the current label is drawn, in the header row. It moves only when the next section's tag
	// arrives under it: that tag pushes it up and out of the window (.index is clipped), one row of travel.
	const idleY = $derived(narrow ? secs.map((_, i) => Math.min(headRow, (tagY[i + 1] ?? Infinity) - row)) : tagY.map((ty, i) => Math.min(stack(i), Math.max(dock(i), ty - D))));
	// desktop: the highlight goes to the incoming section as soon as its tag scrolls into view (its trace goes live).
	// narrow: only the label held in the header row is lit (where you are); labels riding in are plain headings.
	const current = $derived(
		narrow
			? y >= max - 1 ? N - 1 : tagY.reduce((c, ty, i) => (ty <= headRow + 1 ? i : c), -1) // page end: the last section
			: y >= max - 1 ? N - 1 : tagY.reduce((c, ty, i) => (ty < H ? i : c), -1) // none while only the first section shows
	);
	// narrow: a section whose tag has reached the header row is named by the docked label, so its own tag hides
	$effect(() => secs.forEach((s, i) => s.el.toggleAttribute('data-docked', narrow && i <= current)));
	const overY = $derived(
		secs.reduce<number[]>((ys, _, i) => [...ys, Math.max(top + (track * rest(i)) / max, i ? ys[i - 1] + row : top)], [])
	);
	const t = $derived(mode.current);
	const lerp = (a: number, b: number) => a + (b - a) * t;
	const labelY = $derived(idleY.map((v, i) => lerp(v, overY[i] ?? v)));
	const stepNow = $derived(lerp(step, track / 100)); // px per 1%
	const offset = $derived(lerp(y, 0)); // the idle ruler scrolls with the page; the overview doesn't

	// trace, in tape coordinates (x relative to the tape's left edge)
	const trace = (i: number) => {
		const ly = idleY[i], ty = tagY[i], g = ty - ly;
		if (g <= 0.5) return null;
		const lx = u, tx = secs[i].tx - left + 1.5 * u; // the end marker's centre: 1½u clear of the tag text (one full character of air)
		const c = -(N - 1 - i) * u; // fixed lane corner: lowest label innermost, +1u per label up
		// the drawn part: fraction f of the whole route, measured from the tag end (cut here, so the line can be
		// dotted: a dash pattern can't also be used to hide the rest)
		const pts = [[tx, ty], [c - g, ty], [c, ly], [lx, ly]];
		const len = pts.slice(1).map(([x, y], k) => Math.hypot(x - pts[k][0], y - pts[k][1]));
		let left_ = Math.min(1, g / D) * len.reduce((a, b) => a + b, 0);
		let d = `M ${tx} ${ty}`;
		for (let k = 0; k < len.length && left_ > 0; k++) {
			const q = Math.min(1, left_ / len[k]);
			d += ` L ${pts[k][0] + (pts[k + 1][0] - pts[k][0]) * q} ${pts[k][1] + (pts[k + 1][1] - pts[k][1]) * q}`;
			left_ -= len[k];
		}
		return { d, x: tx, y: ty };
	};
	const traces = $derived(secs.map((_, i) => trace(i)));

	const pad = (n: number) => String(n).padStart(3, '0');

	function setHover(v: boolean) {
		if (v === hover || narrow || touch) return;
		hover = v;
		mode.set(v ? 1 : 0, { duration: prefersReducedMotion.current ? 0 : 300 });
	}

	function move(e: PointerEvent) {
		if (dragging) {
			const f = Math.min(1, Math.max(0, (e.clientY - top) / track));
			scrollTo({ top: f * max, behavior: 'instant' });
		} else if (hover && (e.clientX < left || e.clientY < statusBottom)) setHover(false);
	}

	onMount(() => {
		// not under reduced motion: app.css switches every animation off there, which would leave the chip at the top
		native = CSS.supports('animation-timeline: scroll()') && !prefersReducedMotion.current;
		touch = matchMedia('(hover: none)').matches;
		measure();
		document.fonts.ready.then(measure);
		const ro = new ResizeObserver(measure);
		ro.observe(document.body);
		return () => ro.disconnect();
	});
	afterNavigate(() => tick().then(measure));
</script>

<svelte:window bind:scrollY={y} onresize={measure} onpointermove={move} onpointerup={() => (dragging = false)} onpointercancel={() => (dragging = false)} />

<aside class="tape" class:hover aria-label="Page index" bind:this={tapeEl}>
	<div class="status" bind:this={status}><Status /></div>

	{#if H}
		<!-- hover zone: only live while hovering, so content under the tape stays reachable otherwise -->
		<div class="zone" style="top: {statusBottom}px" role="presentation"></div>

		{#if !narrow}
			<svg class="traces" aria-hidden="true" style="opacity: {1 - t}">
				{#each traces as t, i (i)}
					{#if t}
						<path d={t.d} class:live={tagY[i] < H} />
						{#if tagY[i] < H}<rect x={t.x - 2.5} y={t.y - 2.5} width="5" height="5" />{/if}
					{/if}
				{/each}
			</svg>
		{/if}

		<ol class="index">
			{#each secs as s, i (s.el)}
				{#if !narrow || i === current}<li style="translate: 0 calc({labelY[i] - row / 2}px - var(--window-top, 0px))">
					<button class:current={i === current} class:lit={!hover && traces[i] && tagY[i] < H}
						onclick={() => scrollTo({ top: rest(i) })}>{narrow ? '' : String(s.n).padStart(2, '0') + ' '}{s.tag}</button>
				</li>{/if}
			{/each}
		</ol>

		<div class="scale" style="top: {statusBottom}px" aria-hidden="true" onpointerenter={() => setHover(true)}>
			<!-- one ruler: real scale while idle, the whole page on hover; 5% labels fade as it compresses -->
			<div class="ruler" class:ride
				style="top: {top - statusBottom}px; height: {100 * stepNow + 1}px; --step: {stepNow}px; {ride ? `--travel: ${-max}px` : `transform: translateY(${-offset}px)`}">
				{#each Array(21) as _, k}<span style="top: {k * 5 * stepNow}px; opacity: {k % 2 ? 1 - t : 1}">{pad(k * 5)}</span>{/each}
			</div>
		</div>

		<div class="marker" class:ride style={ride ? `top: ${top}px; --travel: ${track}px` : `top: ${top}px; translate: 0 ${(track * y) / max}px`} role="slider" tabindex="-1"
			aria-label="Scroll position" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
			onpointerdown={(e) => { dragging = true; setHover(true); e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); }}>
			<span class="chip">{pad(pct)}</span><i></i>
		</div>
	{/if}
</aside>

<style>
	.tape {
		position: fixed;
		top: 0;
		bottom: 0;
		right: calc(var(--edge) + 1px); /* inside the right side rule, never over it */
		width: calc(var(--wing) - 1px);
		z-index: 85;
		pointer-events: none;
		text-transform: uppercase;
	}
	.tape :is(.status, button, .scale, .marker) { pointer-events: auto; }
	.hover .zone { pointer-events: auto; }
	.zone { position: absolute; left: 0; right: 0; bottom: 0; }

	.status {
		position: absolute;
		top: var(--band-low);
		left: 0;
		right: 0;
		border-bottom: 1px solid var(--rule);
	}
	button { all: unset; cursor: pointer; }
	/* current / position readouts: outlined, never filled (a solid fill means a button) */
	/* one row tall (12px text on a half row, ¼ row above and below), 1u each side, like every chip */
	.chip { color: var(--accent); outline: 1px solid var(--accent); outline-offset: -1px; padding: calc(var(--row) / 4) calc(2 * var(--u)) calc(var(--row) / 4) var(--u); background: var(--cut-line), var(--glass); clip-path: var(--cut); }

	/* the parts that change with the page fade with it in the page-change transition (Dissolve.svelte). The traces
	   use a filter: their opacity is already taken (the hover fade, inline). */
	.index, .marker, .scale { opacity: var(--dissolve, 1); }
	.traces { filter: opacity(var(--dissolve, 1)); }
	.traces { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; }
	/* Traces are leader lines, like the callouts on a technical drawing: dotted, in the accent, ending in a small
	   square on the tag. Dotted and flat so they never read as part of the 3D background, whose lines are solid and
	   glow. Wired to a tag on screen: full strength; the leads waiting below the screen stay faint. */
	path { fill: none; stroke: var(--accent); stroke-width: 1; stroke-dasharray: 1 4; stroke-linecap: square; opacity: 0.3; }
	path.live { opacity: 0.9; }
	rect { fill: var(--accent); }

	.index { position: absolute; inset: 0; margin: 0; padding: 0; list-style: none; }
	/* placed with translate (set in the markup), not top: moving a label then costs no layout, only compositing */
	.index li { position: absolute; top: 0; left: var(--u); width: calc(24 * var(--u)); will-change: translate; }
	.index button {
		display: block;
		padding: 0 calc(2 * var(--u)) 0 var(--u); /* 2u right: clear of the cut */
		color: var(--dim);
		white-space: pre;
		background: var(--glass); /* readable over photos scrolling underneath */
		backdrop-filter: blur(8px);
	}
	.index button { transition: color 0.2s; }
	.index button:hover,
	.index .lit { color: var(--text); } /* wired to a tag on screen: normal brightness; highlight stays for current */
	path { transition: opacity 0.2s; }
	.index button { clip-path: var(--cut); }
	.index .current { color: var(--accent); outline: 1px solid var(--accent); outline-offset: -1px; background: var(--cut-line), var(--glass); }
	/* the wordmark as reel item −1: its words chip like the labels */

	.scale { position: absolute; right: 0; bottom: 0; width: calc(8 * var(--u)); overflow: hidden; } /* room for 3 digits ending 4u in */
	.ruler {
		position: absolute;
		right: 0;
		width: 100%;
		background:
			linear-gradient(var(--rule) 1px, transparent 1px) right top / calc(var(--u) / 2) var(--step) repeat-y,
			linear-gradient(var(--rule) 1px, transparent 1px) right top / calc(1.5 * var(--u)) calc(5 * var(--step)) repeat-y;
	}
	.ruler span,
	.marker {
		font-size: 12px;
		line-height: calc(var(--row) / 2);
	}
	.ruler span {
		position: absolute;
		right: calc(4 * var(--u)); /* numbers end 4u from the rule, like the marker's (2u bar + 2u chip padding) */
		transform: translateY(-50%);
		color: var(--rule);
	}
	.marker {
		position: absolute;
		right: 0;
		display: flex;
		align-items: center;
		transform: translateY(-50%);
		cursor: grab;
		touch-action: none;
	}
	/* Dragging the chip scrolls the page by script. touch-action: none stops the browser from also treating the
	   finger's drag as a normal scroll of the page: the two fought each other, and the page jumped end to end. */
	.marker { touch-action: none; }
	/* moved by the page's own scroll, from its start to --travel at the page's end (set in the markup) */
	.ride { animation: ride linear both; animation-timeline: scroll(root block); }
	@keyframes ride { to { translate: 0 var(--travel); } }
	.marker i { width: calc(2 * var(--u)); height: 2px; background: var(--accent); } /* 2u: the chip ends 2u from the rule */

	/* phones/tablets: the scroll box. Spans the frame, under the header, footer and side rules (and the open menu). */
	@media (max-width: 1199px) {
		.tape { left: 0; width: auto; z-index: 70; }
		/* the window labels show in: from under the header to the footer. overflow, not clip-path: a clip-path
		   would cut the labels' backdrop blur off from the page. Labels are placed in screen px, so they subtract the
		   window's top. */
		.index { --window-top: var(--head); top: var(--window-top); bottom: var(--head); overflow: hidden; }
		.index li { left: var(--inset-l); } /* label box on the content edge, like the wordmark */
		/* 2-row touch target. The reel shows labels more than a row apart, so targets don't overlap.
		   The cut moves to a layer of its own (as in Button.svelte), or it would clip the target too. */
		.index button { position: relative; isolation: isolate; background: none; backdrop-filter: none; clip-path: none; }
		.index button::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--glass); backdrop-filter: blur(8px); clip-path: var(--cut); }
		.index .current { outline: none; background: none; }
		.index .current::before { outline: 1px solid var(--accent); outline-offset: -1px; background: var(--cut-line), var(--glass); }
		/* the extra row is all below the label: a docked label sits right under the header, which would cover a half
		   row above it */
		.index button::after { content: ''; position: absolute; inset: 0 0 calc(-1 * var(--row)); }
		.status { display: none; }
		.scale { width: calc(2 * var(--u)); bottom: var(--head); }
		.ruler span { display: none; }
	}
</style>
