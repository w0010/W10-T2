<!-- Contact.svelte: the closing Book a consult section, the same on every page so visitors learn where booking lives.
     Only the lead-in line changes per page (it follows on from what they just read); the button never does.
     No extra room above: the skull's canvas reaches half a screen up under the section before (its blacks are see-
     through, so it reads as background there).
     The one CTA sits where every text box keeps its buttons (an .actions row after the text); the W10-T2 rings
     centre on it and loosen while it's hovered.
     The skull's look (grain, regions, print, background) is static/skull/settings.json, edited in the Skull lab: this
     same section at the bottom of /system, given `controls` (in the text box), `overlay` (handles over the skull)
     and `skull` (the lab's live settings, overriding the saved ones). -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Section from './Section.svelte';
	import Button from './Button.svelte';
	import CodecFace from './CodecFace.svelte';
	import CodecMeter from './CodecMeter.svelte';
	import SkullHalftone, { type SkullSettings } from './SkullHalftone.svelte';
	import { BOOKING_URL } from './contact';

	let {
		lead = '',
		pitch = true,
		controls,
		overlay,
		skull
	}: {
		lead?: string;
		pitch?: boolean; // the stock sentence about the free conversation. Off on Appointments, whose first screen already says it
		controls?: Snippet; // Skull lab only
		overlay?: Snippet;
		skull?: SkullSettings & { flat?: boolean; hover?: boolean };
	} = $props();
	let saved: SkullSettings | null = $state(null);
	const look = $derived(skull ?? saved);
	let hover = $state(false);
	let aim: [number, number] = $state([0, 0]); // pointer over the button, each −1 … 1 (camera orbit)
	let cta: HTMLDivElement;
	let cx = $state(0.34); // ring centre (the button's centre), as a fraction of the stage width
	let cy = $state(0.585); // …and of the stage height
	let avoid = $state(0); // the text box's bottom (with its info line), px from the stage top: phones keep the skull below

	onMount(() => {
		if (!skull) fetch('/skull/settings.json', { cache: 'no-cache' }).then((r) => r.json()).then((v) => (saved = v));
		const section = cta.closest('section')!;
		const stage = section.querySelector<HTMLElement>('.stage')!;
		const measure = () => {
			const s = stage.getBoundingClientRect();
			const c = cta.getBoundingClientRect();
			cx = (c.left + c.width / 2 - s.left) / s.width;
			cy = (c.top + c.height / 2 - s.top) / s.height;
			const info = section.querySelector('.block .info');
			avoid = (info ?? section.querySelector('.block')!).getBoundingClientRect().bottom - s.top;
		};
		measure();
		document.fonts.ready.then(measure);
		const ro = new ResizeObserver(measure);
		ro.observe(stage);
		ro.observe(section.querySelector('.block')!);
		return () => ro.disconnect();
	});
</script>

<Section tag="Book a consult" id="contact" info="TECH-NOIR BIOMECHANICA" bleed>
	{#snippet stage()}
		{#if look}
			<SkullHalftone hover={hover || !!skull?.hover} {aim} center={[cx, cy]} mode={look.mode} regions={look.regions ?? undefined}
				print={look.print} minutiae={look.minutiae} background={look.background} mirror={look.mirror ?? true} {avoid} flat={skull?.flat} />
		{/if}
		{#if overlay}<div class="overlay">{@render overlay()}</div>{/if}
	{/snippet}
	<!-- CODEC: the call screen from Metal Gear Solid's radio. Brad's portrait as a monochrome screen picture (the
	     site's dither, scanlines over it), the caller's name, a frequency (20.07: tattooing since 2007) set into
	     the signal meter (CodecMeter.svelte). Booking a consult is a call, so this is where his face lives. -->
	<div class="codec">
		<!-- the same picture and crop as the Portfolio title (routes/portfolio), smaller: same 4:5 shape -->
		<CodecFace src="/thumbs/avatar-2.webp" alt="Brad Wooten, head turned to one side." focus="50% 35%" />
		<div class="readout-c">
			<p class="micro dim">INCOMING · PTT</p>
			<p class="who">B.E.WOOTEN</p>
			<CodecMeter value="20.07" />
		</div>
	</div>
	<h2 class="sr">Book a consult</h2> <!-- for screen readers and search; the codec block is the visible header -->
	{#if lead}<p>{lead}</p>{/if}
	{#if pitch}
		<p>
			Every tattoo starts with a free 30-minute conversation. Pricing is discussed there.
		</p>
	{/if}
	<div class="actions" bind:this={cta} role="presentation"
		onpointerenter={() => (hover = true)} onpointerleave={() => ((hover = false), (aim = [0, 0]))}
		onpointermove={(e) => { const r = cta.getBoundingClientRect(); aim = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1]; }}
		onfocusin={() => (hover = true)} onfocusout={() => (hover = false)}>
		<Button href={BOOKING_URL}>Book a consult</Button>
	</div>
	{#if controls}<div class="controls">{@render controls()}</div>{/if}
</Section>

<style>
	/* the skull's canvas runs half a screen up, under the previous section (which draws over it: app.css) */
	:global(#contact > .stage) { top: -50vh; }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
	:global(#contact .block > .sr + *) { margin-top: var(--row); } /* the hidden heading takes no row */
	.actions { width: fit-content; } /* hover and aim cover the button only, not the box's full width */

	/* codec, on the grid: the portrait is 14u × 7 rows (the Portfolio title's 16u × 8 rows at seven eighths); 3u
	   to its right, a column 7 rows tall: the micro line (½ row), the callsign (1 row), the meter (5½ rows). */
	.codec { display: flex; gap: calc(3 * var(--u)); align-items: start; --face-w: calc(14 * var(--u)); --face-h: calc(7 * var(--row)); }
	.readout-c { min-width: 0; display: grid; }
	@media (max-width: 1199px) {
		.codec { gap: calc(2 * var(--u)); }
	}
	.readout-c p { margin: 0; }
	.who { color: var(--accent); line-height: var(--row); }
</style>
