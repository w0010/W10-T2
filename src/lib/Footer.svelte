<!-- Footer.svelte: in flow at the page end, transparent (nothing scrolls under it). The fixed side rules stop at its
     wings (+layout measures where it starts).
     Mirrors the header band. The seal :職人気質 (shokunin katagi, the craftsman's spirit)
     mirrors the wordmark: wordmark top-left, seal bottom-right, where a print's maker stamps it.
     Phones/tablets: fixed, the bottom of the screen's bezel (the header mirrored); the scroll box's stacked section
     labels end on the seal's row. -->
<script lang="ts">
	import Band from './Band.svelte';
	const SEAL = ['職', '人', '気', '質'];
</script>

<footer>
	<div class="band"><Band flip /></div>
	<span class="copy">© {new Date().getFullYear()} B.E.WOOTEN</span>
	<span class="seal" lang="ja" title="職人気質 · shokunin katagi · the craftsman's spirit"
		>:{#each SEAL as c}<b>{c}</b>{/each}</span
	>
</footer>

<style>
	footer {
		position: relative;
		z-index: 80; /* above the falloff (+layout), which stays fixed to the screen's bottom edge */
		height: var(--head);
	}
	.band { position: absolute; top: 0; left: var(--edge); right: var(--edge); height: var(--bevel); }

	.copy,
	.seal {
		position: absolute;
		top: calc(var(--row) / 2);
	}
	.copy { left: calc(var(--edge) + 2 * var(--u)); color: var(--dim); }

	/* CJK glyphs take two cells, as in a terminal, so the seal stays on the columns */
	.seal { right: calc(var(--edge) + 2 * var(--u)); color: var(--accent); }
	.seal b { display: inline-block; width: calc(2 * var(--u)); text-align: center; font-weight: 400; font-style: normal; }

	@media (max-width: 1199px) {
		footer { position: fixed; left: 0; right: 0; bottom: env(safe-area-inset-bottom, 0px); }
		.band { top: calc(var(--head) - var(--band-low)); left: 0; } /* mirror of the header: centre line ¼ row off the edge */
		.copy { display: none; }
	}
</style>
