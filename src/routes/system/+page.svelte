<!-- /system: the living spec sheet for the v11 design system. Not linked from the nav. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '$lib/Button.svelte';
	import Section from '$lib/Section.svelte';
	import PixelText from '$lib/PixelText.svelte';
	import Contact from '$lib/Contact.svelte';
	import type { Grain, Print, SkullSettings } from '$lib/SkullHalftone.svelte';
	import Harmonograph from '$lib/Harmonograph.svelte';

	// Skull lab = the real Contact section (bottom of the page). It starts from static/skull/settings.json and, in dev,
	// saves every change back to it (via /api/skull-lab), so what you see here is what every page's Contact shows.
	let skull: SkullSettings | null = $state(null);
	let flat = $state(true); // print: the whole frame, no skull
	let tight = $state(false); // hold the hover state (the button does it too)
	let saveState = $state('');
	onMount(() => {
		fetch('/skull/settings.json', { cache: 'no-cache' }).then((r) => r.json()).then((v) => (skull = v));
	});
	$effect(() => {
		if (!skull) return;
		const body = JSON.stringify($state.snapshot(skull));
		const t = setTimeout(async () => {
			const r = await fetch('/api/skull-lab', { method: 'POST', body }).catch(() => null);
			saveState = r?.ok ? 'SAVED' : 'NOT SAVED (dev server only)';
		}, 400);
		return () => clearTimeout(t);
	});
	const GRAINS: Grain[] = ['rings', 'lines', 'hatch', 'frottage', 'print'];
	const REGION_NAMES = ['BLACK', 'RED', 'GREEN', 'BLUE'];
	const cycle = (i: number) => skull?.regions && (skull.regions[i] = GRAINS[(GRAINS.indexOf(skull.regions[i]) + 1) % GRAINS.length]);
	const handles = (t: Print['type']): ('core' | 'tip' | 'delta' | 'bend')[] =>
		t === 'loop' ? ['core', 'tip', 'delta'] : t === 'whorl' ? ['core', 'bend', 'tip'] : ['core', 'tip'];
	let field: HTMLDivElement = $state()!; // the handles' layer = the skull stage
	// drag a handle (stage fractions); follow: a point that moves along by half (B keeps its bend while C or T moves)
	const drag = (pt: number[], follow?: number[]) => () => {
		const block = field.closest('section')!.querySelector('.block')!; // handles can't follow under the text box
		const move = (ev: PointerEvent) => {
			const b = block.getBoundingClientRect();
			if (ev.clientX > b.left && ev.clientX < b.right && ev.clientY > b.top && ev.clientY < b.bottom) return;
			const r = field.getBoundingClientRect();
			const x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
			const y = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
			if (follow) ((follow[0] += (x - pt[0]) / 2), (follow[1] += (y - pt[1]) / 2));
			pt[0] = x;
			pt[1] = y;
		};
		const up = () => (removeEventListener('pointermove', move), removeEventListener('pointerup', up));
		addEventListener('pointermove', move);
		addEventListener('pointerup', up);
	};
	import { BOOKING_URL } from '$lib/contact';

	// The drawn grid is on every page (Section.svelte). This switch turns it off and on site-wide, until reload.
	let grid = $state(true);
	$effect(() => {
		grid ? document.documentElement.style.removeProperty('--grid-line') : document.documentElement.style.setProperty('--grid-line', 'transparent');
	});
	let u = $state(''), row = $state('');
	onMount(async () => {
		await document.fonts.ready; // ch is measured from the loaded body font
		const cs = getComputedStyle(document.documentElement);
		u = cs.getPropertyValue('--u');
		row = cs.getPropertyValue('--row');
	});
</script>

<svelte:head>
	<title>System · Wooten Tattoo</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<Section tag="Index" info="CYBERPUNK :: PROCEDURAL :: BLACKOUT :: OPTICAL">
		<h1>Wooten Tattoo</h1>
		<p>Designed on a 3D scan of your body.</p>
		<div class="actions">
			<Button href={BOOKING_URL}>Book a consult</Button>
			<Button href="/workflow">See the workflow</Button>
		</div>
	</Section>

	<Section tag="Grid" info="1u = 1ch · 1 row = 1lh">
		<h2>Grid</h2>
		<p>1u = <span class="hl">{u}</span> (one character) · 1 row = <span class="hl">{row}</span> (one line)</p>
		<p class="dim">Both come from the body font at :root. Change its size or line height and every gap follows.</p>
		<p><button class="toggle" onclick={() => (grid = !grid)}>[ GRID {grid ? 'ON' : 'OFF'} ]</button></p>
	</Section>

	<Section tag="Text box" info="SECTION.SVELTE">
		<h2>Text box</h2>
		<p>Brackets on the edge, 2u arms. Padding: 1 row, 2u. One blank row between children.</p>
		<p>Tag above, info below, each in a half-row ¼ row off the box. Hugs its content, max 60u.</p>
		<p class="dim">Hover it: the reticle lands on these brackets and lights them. The tape's trace lands on the tag's right end.</p>
	</Section>

	<Section tag="Pixel type" info="H3 · DUOSPACE 16 × 2">
		<h2>Pixel type</h2>
		<p class="dim">h3 (default): Duospace 16, anti-aliased, ×2 on every screen; wraps instead of shrinking</p>
		<PixelText text="WHAT'S ON YOUR MIND?" />
		<p class="dim">mono: 1-bit</p>
		<PixelText text="WHAT'S ON YOUR MIND?" mono />
		<p class="dim">bold</p>
		<PixelText text="WHAT'S ON YOUR MIND?" bold />
	</Section>

	<Section tag="Harmonograph" info="HARMONOGRAPH.SVELTE">
		<h2>Harmonograph</h2>
		<p class="dim">Moved out of Polyspace. Place it anywhere: an interstitial, or between sections.</p>
		{#snippet after()}
			<div class="lab"><Harmonograph /></div>
		{/snippet}
	</Section>

	<Section tag="Type">
		<h2>Type</h2>
		<p>Body: Duospace 16 / 24. <strong>Bold italic</strong> for emphasis.</p>
		<p class="dim">Dim: labels and secondary text, same size.</p>
		<p><span class="hl">Highlight</span> is a filled box with 1u padding.</p>
		<p class="micro dim">MICRO 12 / 12 · scale marks and readouts only; off the column grid</p>
	</Section>

	<Section tag="Buttons">
		<h2>Buttons</h2>
		<div class="actions">
			<Button href={BOOKING_URL}>External</Button>
			<Button href="/portfolio">Another page</Button>
			<Button href="#targets">Down this page</Button>
			<Button href="#top" glyph="^">Up</Button>
		</div>
	</Section>

	<Section tag="Targets" id="targets">
		<h2>Targets</h2>
		<p class="dim">Media blocks: the reticle prints their name above and the readout below.</p>
		{#snippet after()}
			<div class="tiles">
				<figure data-tgt="Bodysuit / Neotribal" data-tgt-info="FIT 100%   ^ 06 SESSIONS"></figure>
				<figure data-tgt="Sleeve / Biomech" data-tgt-info="FIT 100%   ^ 03 SESSIONS"></figure>
				<figure data-tgt></figure>
			</div>
		{/snippet}
	</Section>
	{#if skull}
		<Contact skull={{ ...skull, flat: skull.mode === 'print' && flat, hover: tight }}>
			{#snippet controls()}
				<p class="micro dim">SKULL LAB · edits the Contact skull on every page · {saveState}</p>
				<div class="actions">
					{#each GRAINS as g}
						<button class="toggle" class:on={skull!.mode === g} onclick={() => (skull!.mode = g)}>[ {g.toUpperCase()} ]</button>
					{/each}
				</div>
				<div class="actions">
					<button class="toggle" class:on={tight} onclick={() => (tight = !tight)}>[ HOVER {tight ? 'ON' : 'OFF'} ]</button>
					<button class="toggle" class:on={skull!.background === 'block'} onclick={() => (skull!.background = skull!.background === 'block' ? 'through' : 'block')}>[ BG {skull!.background.toUpperCase()} ]</button>
					<button class="toggle" onclick={() => (skull!.mirror = !(skull!.mirror ?? true))}>[ FACING {(skull!.mirror ?? true) ? 'LEFT' : 'RIGHT'} ]</button>
					<button class="toggle" class:on={!!skull!.regions} onclick={() => (skull!.regions = skull!.regions ? null : ['rings', 'print', 'lines', 'frottage'])}>[ REGIONS {skull!.regions ? 'ON' : 'OFF'} ]</button>
				</div>
				{#if skull!.regions}
					<div class="actions">
						{#each skull!.regions as g, i}
							<button class="toggle" onclick={() => cycle(i)}>[ {REGION_NAMES[i]}: {g.toUpperCase()} ]</button>
						{/each}
					</div>
				{/if}
				{#if skull!.mode === 'print' || skull!.regions?.includes('print')}
					<div class="actions">
						{#each ['loop', 'whorl', 'arch'] as t}
							<button class="toggle" class:on={skull!.print.type === t} onclick={() => (skull!.print.type = t as Print['type'])}>[ {t.toUpperCase()} ]</button>
						{/each}
						{#if skull!.print.type === 'whorl'}
							<button class="toggle" onclick={() => (skull!.print.twist = (skull!.print.twist + 1) % 3)}>[ TWIST {skull!.print.twist} ]</button>
						{/if}
						{#if skull!.mode === 'print'}
							<button class="toggle" class:on={flat} onclick={() => (flat = !flat)}>[ {flat ? 'FLAT' : 'ON SKULL'} ]</button>
						{/if}
					</div>
					<p class="dim">Drag C (core), T (rod tip){skull!.print.type === 'loop' ? ', D (delta)' : skull!.print.type === 'whorl' ? ', B (bend)' : ''}. ± dots: ridge endings / forks; double-click flips.</p>
				{/if}
			{/snippet}
			{#snippet overlay()}
				<div class="field" bind:this={field}>
					{#if skull!.mode === 'print' || skull!.regions?.includes('print')}
						{#each handles(skull!.print.type) as k}
							<button class="pt key" style="left: {skull!.print[k][0] * 100}%; top: {skull!.print[k][1] * 100}%"
								title="{k}: {skull!.print[k][0].toFixed(2)}, {skull!.print[k][1].toFixed(2)}"
								onpointerdown={drag(skull!.print[k], k === 'core' || k === 'tip' ? skull!.print.bend : undefined)} data-l={k[0].toUpperCase()}></button>
						{/each}
						{#each skull!.minutiae as m}
							<button class="pt" class:neg={m[2] < 0} style="left: {m[0] * 100}%; top: {m[1] * 100}%"
								title="{m[0].toFixed(2)}, {m[1].toFixed(2)}, {m[2] > 0 ? '+' : '−'}1"
								onpointerdown={drag(m)} ondblclick={() => (m[2] = -m[2])} data-l={m[2] > 0 ? '+' : '−'}></button>
						{/each}
					{/if}
				</div>
			{/snippet}
		</Contact>
	{/if}
</main>

<style>
	main { position: relative; z-index: 1; }
	.toggle { all: unset; cursor: pointer; color: var(--accent); }
	.toggle.on { background: var(--accent); color: var(--bg); }
	/* hollow, so the fork or core under it stays visible */
	.pt { all: unset; pointer-events: auto; position: absolute; z-index: 1; translate: -50% -50%; width: 10px; height: 10px; cursor: grab; outline: 1px solid var(--lock); touch-action: none; }
	.pt::after { content: attr(data-l); position: absolute; left: 14px; top: -8px; font-size: 12px; color: var(--lock); }
	.pt.key { outline: 2px solid var(--text); }
	.pt.key::after { color: var(--text); }
	.pt.neg { outline-style: dashed; }
	.field { position: absolute; inset: 0; }
	.lab { position: relative; height: calc(28 * var(--row)); margin-top: calc(2 * var(--row)); }
	.tiles { display: flex; flex-wrap: wrap; gap: calc(3 * var(--row)) calc(4 * var(--u)); margin-top: calc(3 * var(--row)); }
	.tiles figure {
		width: calc(24 * var(--u));
		height: calc(12 * var(--row));
		outline: 1px solid var(--rule);
		outline-offset: -1px;
	}
</style>
