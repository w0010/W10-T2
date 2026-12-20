<!-- +layout.svelte -->
<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { beforeNavigate, afterNavigate } from '$app/navigation';
	import Header from '$lib/Header.svelte';
	import Footer from '$lib/Footer.svelte';
	import Tape from '$lib/Tape.svelte';
	import type { Component } from 'svelte';
	import Reticle from '$lib/Reticle.svelte';
	import Dither from '$lib/Dither.svelte';
	import Glass from '$lib/Glass.svelte';
	import Dissolve from '$lib/Dissolve.svelte';

	let { children } = $props();

	// The 3D background (Polyspace, and the 3D library it brings) loads after the page has appeared: on a slow
	// connection its code competed with the page's first photo and text. It fades in on its own when it starts.
	let Background: Component | null = $state(null);
	onMount(() => {
		const go = () => import('$lib/Polyspace.svelte').then((m) => (Background = m.default));
		if (document.readyState === 'complete') go();
		else addEventListener('load', go, { once: true });
	});

	// A new page opens at its top at once. The site scrolls smoothly (app.css: scroll-behavior), which also made
	// the jump to the top of a new page an animated scroll: the page visibly ran back up, and the background turned
	// with it. Smooth scrolling is switched off for the length of a navigation.
	beforeNavigate(() => (document.documentElement.style.scrollBehavior = 'auto'));
	afterNavigate(() => (document.documentElement.style.scrollBehavior = ''));

	// The side rules are fixed (so they always meet the header's wing corners) and stop where the footer starts.
	let y = $state(0);
	let H = $state(0);
	let footTop = $state(Infinity); // footer top, document px
	const rulesBottom = $derived(Math.max(0, H - (footTop - y)));

	onMount(() => {
		const foot = document.querySelector('footer')!;
		const measure = () => (footTop = foot.getBoundingClientRect().top + scrollY);
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(document.body);
		return () => ro.disconnect();
	});
</script>

<svelte:window bind:scrollY={y} bind:innerHeight={H} />

<Dither />
<Glass />
<Header />
<div class="rules" style="--bottom: {rulesBottom}px" aria-hidden="true"></div>
<div class="frame">
	{@render children()}
	<div class="falloff bot" aria-hidden="true"><i></i><i></i><i></i></div>
</div>
<Footer />
<!-- falloff: the page blurs and loses colour toward the screen's top edge (and the page's bottom: in .frame) -->
<div class="falloff top" aria-hidden="true"><i></i><i></i><i></i></div>
<Dissolve />
<Tape />
{#if Background}<Background />{/if}
<Reticle />
<!-- <div class="vignette" aria-hidden="true"></div> toggled off for a look (Nov 2026) -->
<div class="grain" aria-hidden="true"></div>

<style>
	.rules {
		position: fixed;
		top: var(--band-low);
		left: var(--edge);
		right: var(--edge);
		bottom: var(--bottom);
		border-inline: 1px solid var(--rule);
		pointer-events: none;
		z-index: 90; /* bezel: above the header's menu veil */
	}
	/* phones/tablets: right rule only, between the header's and the (fixed) footer's wings */
	@media (max-width: 1199px) {
		.rules { left: 0; bottom: var(--band-low); border-left: 0; }
		.frame { padding-bottom: var(--head); } /* the footer's place, now that it's fixed */
	}

	/* Finish over everything, fixed, so it reads as the screen's own texture, not the page's: a faint radial
	   vignette, and static grain. The grain is its own element so its overlay blend reaches the page (inside another
	   layered element it would only blend with that). Opaque grey noise, made in sRGB: its mean is mid-grey, which
	   overlay leaves unchanged, so it adds texture without lifting the blacks; opacity sets the strength. */
	.vignette,
	.grain { position: fixed; inset: 0; z-index: 100; pointer-events: none; }
	.vignette { background: radial-gradient(ellipse at center, transparent 55%, rgb(0 0 0 / 0.3)); }
	.grain {
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		mix-blend-mode: overlay;
		opacity: 0.25;
	}

	/* Falloff: the screen seen at a steep angle. Top: fixed to the screen's top edge. Bottom: sits with the footer
	   (desktop: at the page's end, behind the in-flow footer; phones: fixed, as the footer is).
	   Three backdrop layers, each masked to start further out, so the blur builds toward the edge as the colour drops
	   to the site's own teal, dimmed (sepia's ~35° turned 130° ≈ the accent's 167°). No colour of its own: a second
	   hue at the edges (it was magenta, then violet) drew the eye to them and read as a bad viewing angle, not depth. It backs the header and
	   footer, so their text needs no glass of its own. Under the labels, header and footer.
	   Depth: header + 1 row on phones; header + 5 rows on desktop, where the screen has room to turn away. */
	.falloff { position: fixed; left: 0; right: 0; height: calc(var(--head) + 5 * var(--row)); z-index: 65; pointer-events: none; --to: top; }
	@media (max-width: 1199px) { .falloff { height: calc(var(--head) + var(--row)); } }
	.falloff.top { top: 0; }
	.falloff.bot { position: absolute; bottom: calc(-1 * var(--head)); --to: bottom; } /* .frame's end + the footer */
	@media (max-width: 1199px) { .falloff.bot { position: fixed; bottom: 0; } }
	.falloff i { position: absolute; inset: 0; -webkit-backdrop-filter: var(--f); backdrop-filter: var(--f); -webkit-mask-image: var(--m); mask-image: var(--m); }
	.falloff i:nth-child(1) { --f: blur(2px) saturate(0.5); --m: linear-gradient(to var(--to), transparent, #000 40%); }
	.falloff i:nth-child(2) { --f: blur(5px) grayscale(1) sepia(1) hue-rotate(130deg) saturate(0.7) brightness(0.7); --m: linear-gradient(to var(--to), transparent 25%, #000 65%); }
	.falloff i:nth-child(3) { --f: blur(10px) grayscale(1) sepia(1) hue-rotate(130deg) saturate(0.7) brightness(0.45); --m: linear-gradient(to var(--to), transparent 50%, #000 90%); }
	/* Touch devices: one layer instead of three. Each layer re-blurs everything behind it on every frame (the 3D
	   background moves), which a tablet's GPU felt. The one layer is the three's middle step, faded in over the
	   same depth: the same blur-and-darken toward the edge, in one pass. */
	@media (hover: none) {
		.falloff i:nth-child(1) { --f: blur(6px) grayscale(1) sepia(1) hue-rotate(130deg) saturate(0.7) brightness(0.55); --m: linear-gradient(to var(--to), transparent, #000 85%); }
		.falloff i:nth-child(n + 2) { display: none; }
	}
	/* Content spans the frame (gutter to gutter) and scrolls under the tape; only text keeps clear of it. */
	.frame {
		position: relative; /* holds the bottom falloff at the page's end */
		padding: 0 var(--inset-r) 0 var(--inset-l); /* the header overlays; sections place their own content from --dock */
		min-height: 100vh;
	}
	/* The page-change transition (Dissolve.svelte) fades what is in each section, not the section: its drawn grid
	   is the screen the content appears on, so it stays lit while the pages change. */
	.frame :global(section > *) { opacity: var(--dissolve, 1); }
</style>
