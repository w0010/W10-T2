<!-- Tape.svelte: the right-hand instrument (desktop only). Fixed; hangs under the header band's right wing,
     just inside the right side rule (which is its spine).
     · Status box (Status.svelte).
     · Index: one label per `main section[data-tag]`, read from the page, so reordering sections just works.
     · Labels and lines are laid into the page (the RAILS, below the tape's own markup) and moved by the browser with
       the scroll, never placed by script, so they cannot trail behind it. One rule covers every phase:
         label y = clamp(tag y − D, its dock slot, its bottom-stack slot)      D = 4 rows
         line    = tag's right end → left along the tag row → 45° up → along the label row to the label
       Off screen below: the label waits in the bottom stack and its line runs off the bottom ("into the abyss").
       Approach: the label rides with its section, line rigid.
       Ceiling: the label docks; the tag keeps rising and the line draws back into it.
       A label is a chip (outlined, accent) while its line is live (its tag on screen, below it), and the label of the
       section you are in stays a chip after its line has gone. Every other label is dim.
       Each label keeps one lane for life (lowest label innermost, +1u per label up), so lines never cross or jump.
     · HOVER (over the ruler or the position marker, not the labels: a label must stay under the pointer that is
       about to click it): the tape compresses (and expands back on leave): ticks squeeze from the real scale to the whole page on
       the same track, the scroll offset unwinds, labels glide to their section's rest %, lines fade. One tween: it moves the two
       limits each label is held between until they meet at its overview place.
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
	// sy0: the section's own top (document px)
	type Sec = { el: HTMLElement; n: number; tag: string; ty0: number; tx: number; sy0: number };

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
	let docH = $state(0); // the page's full height
	// RAILS: on the desktop layout the labels and their lines are laid into the page and the browser moves them with
	// the scroll (see the .rails markup below). Script only sets the limits a label is held between and switches
	// classes at section boundaries.
	const rails = $derived(!narrow);
	// THE LINE: one dash for every part of every line: 2px on, 3px off, 1px thick, the leader lines' pattern since
	// the first version. The flat parts are drawn in whole screen pixels (like the codec meter's bars): at a display
	// scale such as 133%, a 2px dash that starts between two screen pixels comes out a different width and
	// brightness each time. snap() puts a length on the screen's own pixel grid.
	let dpr = $state(1);
	const snap = (v: number) => Math.round(v * dpr) / dpr;
	// up: how far a flat line starts above the row's centre line (half its thickness, in whole screen pixels)
	const dash = $derived({ on: snap(2), period: snap(5), thick: Math.max(1, Math.round(dpr)) / dpr, up: Math.floor(Math.max(1, Math.round(dpr)) / 2) / dpr });
	const ride = $derived((narrow || touch) && native);

	function measure() {
		const cs = getComputedStyle(document.documentElement);
		u = parseFloat(cs.getPropertyValue('--u')) || u;
		row = parseFloat(cs.getPropertyValue('--row')) || row;
		H = innerHeight;
		dpr = devicePixelRatio || 1;
		// The page's height, measured with the rails collapsed: they are as tall as the page themselves, so measured
		// with them, a long page's height outlived it (after going to a shorter page, the old height stayed as empty
		// space below the footer).
		const railsEl = document.querySelector<HTMLElement>('.rails');
		const railsH = railsEl?.style.height ?? '';
		if (railsEl) railsEl.style.height = '0';
		docH = document.documentElement.scrollHeight;
		if (railsEl) railsEl.style.height = railsH;
		max = Math.max(1, docH - H);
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
				return { el, n, tag: el.dataset.tag ?? '', ty0: (t ? r.top + r.height / 2 : r.top) + scrollY, tx: t ? r.right : r.left, sy0: el.getBoundingClientRect().top + scrollY };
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
	// Where a section comes to rest when its label is clicked (or a link jumps to it): its label just docked, the
	// tag D below it, so the line is at its full length, bend and all, and lit. (D is 0 on compact screens: the tag
	// lands on the dock row.) Resting with the tag on the label's row left a flat, dim line.
	const rest = (i: number) => Math.min(max, Math.max(0, secs[i].ty0 - dock(i) - D));
	// links that jump to a section (#cyberpunk, #expect) stop at the same place: the browser stops a section's top
	// scroll-padding-top + scroll-margin-top down the screen, so the margin makes up the difference
	$effect(() => {
		const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
		secs.forEach((s, i) => (s.el.style.scrollMarginTop = `${Math.max(0, s.sy0 - (s.ty0 - dock(i) - D) - padding)}px`));
	});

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
	// The two limits a label is held between: its dock slot above and its stack slot below. Hovering the ruler tweens
	// both to the label's overview place, so the label glides there whatever the scroll, and back.
	const topLim = (i: number) => lerp(dock(i), overY[i] ?? dock(i));
	const botLim = (i: number) => lerp(stack(i), overY[i] ?? stack(i));
	// a label's line is live while its tag is on screen and still below the label
	const live = $derived(secs.map((_, i) => tagY[i] < H && tagY[i] - idleY[i] > 0.5));
	const stepNow = $derived(lerp(step, track / 100)); // px per 1%
	const offset = $derived(lerp(y, 0)); // the idle ruler scrolls with the page; the overview doesn't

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

		<!-- compact screens: the one docked label (see the top of this file). The desktop's labels are the RAILS below. -->
		{#if narrow}
			<ol class="index">
				{#each secs as s, i (s.el)}
					{#if i === current}<li style="translate: 0 calc({idleY[i] - row / 2}px - var(--window-top, 0px))">
						<button class="current" onclick={() => scrollTo({ top: rest(i) })}>{s.tag}</button>
					</li>{/if}
				{/each}
			</ol>
		{/if}

		<div class="scale" style="top: {statusBottom}px" aria-hidden="true" onpointerenter={() => setHover(true)}>
			<!-- one ruler: real scale while idle, the whole page on hover; 5% labels fade as it compresses -->
			<div class="ruler" class:ride
				style="top: {top - statusBottom}px; height: {100 * stepNow + 1}px; --step: {stepNow}px; {ride ? `--travel: ${-max}px` : `transform: translateY(${-offset}px)`}">
				{#each Array(21) as _, k}<span style="top: {k * 5 * stepNow}px; opacity: {k % 2 ? 1 - t : 1}">{pad(k * 5)}</span>{/each}
			</div>
		</div>

		<div class="marker" class:ride style={ride ? `top: ${top}px; --travel: ${track}px` : `top: ${top}px; translate: 0 ${(track * y) / max}px`} role="slider" tabindex="-1"
			aria-label="Scroll position" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
			onpointerdown={(e) => { if (e.pointerType === 'touch') return; dragging = true; setHover(true); e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); }}>
			<span class="chip">{pad(pct)}</span><i></i>
		</div>
	{/if}
</aside>

<!-- RAILS (the desktop layout): the labels and their lines, made so that the browser moves every part with the
     scroll:
       label   position: sticky in a rail as tall as the page. It lies 4 rows above its section's tag (so it rides
               with the section), and sticky holds it at its dock slot above and its stack slot below. That is the
               whole rule  label y = clamp(tag y - D, dock, stack),  done by the browser.
       line    tag -> along the tag's row -> 45 degrees up -> the label. The 45 degree part hangs from a sticky pin
               that sits exactly where the label does, and is cut off at the tag's row by its box (which ends
               there). The part along the tag's row is the reverse: a strip one pixel tall, fixed to the page on
               the tag's row, showing a sticky triangle that fills everything left of the 45 degree line. So the
               two parts always meet in the corner, wherever the label and the tag are: long while the label waits
               at the bottom, rigid while it rides, and drawing back into the tag once it has docked.
     Script only switches classes when a section crosses a boundary (current, live). -->
{#if rails && H}
	<div class="rails" style="height: {docH - 2}px; --on: {dash.on}px; --period: {dash.period}px; --thick: {dash.thick}px; --up: {dash.up}px">
		{#each secs as s, i (s.el)}
			{@const ty = snap(s.ty0)}
			{@const lane = snap(left - (N - 1 - i) * u)}
			{@const pin = `top: ${snap(topLim(i))}px; bottom: ${snap(H - botLim(i))}px; margin-left: ${lane}px`}
			{@const gap = `height: ${snap(ty - D)}px`}
			<div class="strip" class:live={live[i]} style="opacity: {1 - t}; clip-path: polygon({snap(s.tx + 1.5 * u)}px {ty - dash.up}px, 100% {ty - dash.up}px, 100% {ty - dash.up + dash.thick}px, {snap(s.tx + 1.5 * u)}px {ty - dash.up + dash.thick}px)">
				<i class="gap" style={gap}></i><i class="pin" style={pin}><b class="plane"></b></i>
			</div>
			<div class="fall" class:live={live[i]} style="opacity: {1 - t}; height: {ty}px">
				<i class="gap" style={gap}></i><i class="pin" style={pin}><svg class="diag" aria-hidden="true"><line x1="0" y1="0" x2="-3000" y2="3000" /></svg><b class="stub" style="width: {snap(left + u) - lane}px"></b></i>
			</div>
			<i class="end" style="opacity: {1 - t}; left: {s.tx + 1.5 * u - 2.5}px; top: {ty - 2.5}px"></i>
			<div class="rail">
				<i class="gap" style="height: {snap(ty - D) - row / 2}px"></i>
				<button class="label" class:current={i === current || live[i]}
					style="top: {snap(topLim(i)) - row / 2}px; bottom: {snap(H - botLim(i)) - row / 2}px; margin-left: {snap(left + u)}px"
					onclick={() => scrollTo({ top: rest(i) })}>{String(s.n).padStart(2, '0')} {s.tag}</button>
			</div>
		{/each}
	</div>
{/if}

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

	/* the parts that change with the page fade with it in the page-change transition (Dissolve.svelte) */
	.index, .marker, .scale { opacity: var(--dissolve, 1); }
	/* RAILS (see the markup) */
	/* overflow clip: nothing inside may add to the page's height, not even a part still sized for the previous page
	   while measure() reads it (clip, unlike hidden, keeps the sticky parts working) */
	.rails { position: absolute; top: 0; left: 0; width: 100%; overflow: clip; z-index: 85; pointer-events: none; text-transform: uppercase; opacity: var(--dissolve, 1); --c: var(--rule); }
	.rails > div { position: absolute; top: 0; left: 0; width: 100%; height: 100%; overflow: clip; } /* clip: also keeps the long shapes from adding to the page's height */
	/* Each sticky part lies under a spacer as tall as its distance down the page, not under a margin: a sticky box
	   may not carry its margin out of its container, so a margin that tall would stop it from ever being held up. */
	.rails .gap { display: block; }
	.rails .pin { position: sticky; display: block; width: 0; height: 0; }
	/* a line is dashed 3px on, 4px off. Waiting for its section it is in the frame's line colour; once its tag is on
	   screen, the accent. (Colour, not opacity: a faded dashed line all but vanished.) */
	.strip.live, .fall.live { --c: var(--accent); }
	/* everything left of the 45 degree line through the pin, filled with the dotted line's pattern */
	/* THE LINE's dash (--on, --period, --thick: whole screen pixels, set in the markup). It is written out on each
	   part that uses it: defined once on .rails, it would be worked out there, with the waiting colour, and never
	   pick up a live line's --c. */
	/* everything left of the 45 degree line through the pin, filled with the dash as stripes. A whole number of
	   periods wide, so the stripes start on a screen pixel. */
	.plane { position: absolute; top: 0; right: 0; width: calc(600 * var(--period)); height: calc(600 * var(--period)); clip-path: polygon(100% 0, 0 0, 0 100%); background: repeating-linear-gradient(90deg, var(--c) 0 var(--on), transparent var(--on) var(--period)); }
	/* the 45 degree line, from the pin down and to the left: an SVG stroke (a rotated box came out faint) */
	.diag { position: absolute; top: 0; left: 0; width: 1px; height: 1px; overflow: visible; }
	.diag line { stroke: var(--c); stroke-width: 1; stroke-dasharray: 2 3; }
	/* the last piece: from the top of the 45 degree line along the label's row to the label */
	.stub { position: absolute; top: calc(-1 * var(--up)); left: 0; height: var(--thick); background: repeating-linear-gradient(90deg, var(--c) 0 var(--on), transparent var(--on) var(--period)); }
	.end { position: absolute; width: 5px; height: 5px; background: var(--accent); }
	.label {
		position: sticky;
		display: block;
		width: max-content;
		line-height: var(--row);
		padding: 0 calc(2 * var(--u)) 0 var(--u);
		color: var(--dim);
		white-space: pre;
		background: var(--glass);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
		clip-path: var(--cut);
		pointer-events: auto;
		transition: color 0.2s;
	}
	.label.current { color: var(--accent); outline: 1px solid var(--accent); outline-offset: -1px; background: var(--cut-line), var(--glass); }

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
	.index button { clip-path: var(--cut); }
	.index .current { color: var(--accent); outline: 1px solid var(--accent); outline-offset: -1px; background: var(--cut-line), var(--glass); }
	/* the wordmark as reel item −1: its words chip like the labels */

	.scale { position: absolute; right: 0; bottom: 0; width: calc(8 * var(--u)); overflow: hidden; } /* room for 3 digits ending 4u in */
	.ruler {
		position: absolute;
		right: 0;
		width: 100%;
		/* One stretched gradient per set, not a tile repeated: browsers round a tile's size to whole device pixels,
		   so a 1% tile and a 5% tile rounded differently and the two sets drifted apart down the ruler. */
		background:
			repeating-linear-gradient(var(--rule) 0 1px, transparent 1px var(--step)) right top / calc(var(--u) / 2) 100% no-repeat,
			repeating-linear-gradient(var(--rule) 0 1px, transparent 1px calc(5 * var(--step))) right top / calc(1.5 * var(--u)) 100% no-repeat;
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
	/* Dragging the chip with a mouse scrolls the page by script. A finger can't drag it: on a touch screen the
	   chip lets touches through to the page, so a swipe that starts on it is the browser's own scroll (a scripted
	   drag fought the browser's, and was never as smooth). */
	.marker { touch-action: none; }
	@media (hover: none) {
		.marker { pointer-events: none !important; touch-action: auto; cursor: default; }
	}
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
