<!-- Figure.svelte: an instrument display slot beside a text box (Section's `figure`). Empty, it reads as a
     display waiting for signal: corner brackets, a centre crosshair, a caption. Holding a picture, it shows the
     picture alone (the caption is then only the reticle's hover readout). Later the graphic
     (e.g. the Workflow 3D form in a given render state) mounts inside as children. It's a reticle target. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	let { caption, children }: { caption: string; children?: Snippet } = $props();
</script>

<figure data-tgt={caption.split(' · ')[0]} data-tgt-info={caption.split(' · ').slice(1).join(' · ')}>
	<!-- A display with a picture in it has no brackets of its own: the reticle (Reticle.svelte) puts them on when the
	     pointer is over it, as on any target. Only an empty display draws its own, with a crosshair, so it reads as a
	     slot waiting for signal. -->
	{#if children}{@render children()}{:else}<i class="cross" aria-hidden="true"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><figcaption>{caption}</figcaption>{/if}
</figure>

<style>
	figure { position: relative; margin: 0; width: 100%; height: 100%; }
	.c { position: absolute; width: var(--row); height: var(--row); border: 0 solid var(--rule); }
	/* counted from the end: the four corners are always the last four <i>, with or without the crosshair before them */
	.c:nth-last-of-type(4) { top: 0; left: 0; border-width: 1px 0 0 1px; }
	.c:nth-last-of-type(3) { top: 0; right: 0; border-width: 1px 1px 0 0; }
	.c:nth-last-of-type(2) { bottom: 0; left: 0; border-width: 0 0 1px 1px; }
	.c:nth-last-of-type(1) { bottom: 0; right: 0; border-width: 0 1px 1px 0; }
	.cross { position: absolute; left: 50%; top: 50%; width: calc(2 * var(--u)); height: calc(2 * var(--u)); translate: -50% -50%; opacity: 0.6;
		background: linear-gradient(var(--rule), var(--rule)) center / 100% 1px no-repeat, linear-gradient(var(--rule), var(--rule)) center / 1px 100% no-repeat; }
	/* empty displays only: a glass chip, like the codes on the work wall and the tape's labels */
	figcaption {
		position: absolute;
		left: var(--u);
		top: calc(var(--row) / 2);
		z-index: 4;
		padding: 0 var(--u);
		font-size: 12px;
		line-height: calc(var(--row) / 2);
		text-transform: uppercase;
		color: var(--text);
		background: var(--glass);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
	}
</style>
