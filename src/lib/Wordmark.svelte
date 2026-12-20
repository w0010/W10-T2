<!-- Wordmark.svelte: the site title, in the header at every size:  [∴] WOOTEN tattoo
       [∴]     the icon: Brad's three-dot mark (two solid, one ring; from the old site's logo), on its own: no
               tile and no border. It takes a square of the grid, 1 row × 1 row (= 2.5u). Alone, it is the mark for
               tiny sizes.
       WOOTEN  the name, in the heading serif (Georgia), capitals, spaced. Calm at this small size; the display
               face is kept for the big page titles, where its ornament has room.
       TATTOO  the trade, small and dim. -->
<script lang="ts">
	let { current = false }: { current?: boolean } = $props();
</script>

<a class="mark" href="/" aria-current={current ? 'page' : undefined} aria-label="Wooten Tattoo, home"
	><span class="icon" aria-hidden="true"
		><svg viewBox="0 0 500 500"><circle cx="250" cy="130" r="62" /><circle cx="367" cy="335" r="62" /><circle class="ring" cx="133" cy="335" r="50" /></svg
	></span><span class="w">Wooten</span>{' '}<span class="t">Tattoo</span></a
>

<style>
	.mark { position: relative; display: flex; align-items: center; gap: var(--u); line-height: var(--row); text-decoration: none; text-transform: uppercase; white-space: nowrap; }
	.mark::after { content: ''; position: absolute; inset: var(--tap) 0; } /* 2-row touch target */
	.icon { display: grid; place-items: center; width: var(--row); height: var(--row); color: var(--accent); }
	svg { width: 100%; height: 100%; fill: currentColor; }
	.ring { fill: none; stroke: currentColor; stroke-width: 24; }
	.w { font: 400 calc(0.8 * var(--row)) / var(--row) var(--font-heading); letter-spacing: 0.1em; color: var(--text); }
	.t { font: 12px / var(--row) var(--font-tracked); letter-spacing: 0.3em; color: var(--dim); }
</style>
