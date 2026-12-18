<!-- Button.svelte: [ LABEL GLYPH ] as a filled block, 2 rows tall (a full touch target). Where it sits in a line of
     text (the status box) the parent sets --btn-h: var(--row) and it is 1 row, reaching ½ row each way to touch.
     Glyph follows the href:
     > another page, >> external (opens a new tab), v within this page. Pass glyph="^" to point up. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { href, glyph, children }: { href: string; glyph?: string; children?: Snippet } = $props();

	const external = $derived(/^https?:/.test(href));
	const g = $derived(glyph ?? (external ? '>>' : href.startsWith('#') ? 'v' : '>'));
</script>

<a class="btn" {href} target={external ? '_blank' : undefined} rel={external ? 'noopener' : undefined}
	>{@render children?.()} <span aria-hidden="true">{g}</span></a
>

<style>
	.btn {
		display: inline-block;
		position: relative;
		isolation: isolate;
		--h: var(--btn-h, calc(2 * var(--row)));
		line-height: var(--h);
		padding: 0 calc(3 * var(--u)) 0 calc(2 * var(--u)); /* 1u more on the right: clear of the cut */
		color: var(--bg);
		font-weight: 700; /* upright (Dec 2026: italic retired) */
		text-transform: uppercase;
		text-decoration: none;
		white-space: nowrap;
	}
	/* the block: a layer of its own, so its cut corner (var(--cut)) doesn't also clip the touch target below */
	.btn::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--accent); clip-path: var(--cut); }
	/* the touch target is 2 rows whatever the drawn height */
	.btn::after { content: ''; position: absolute; inset: min(0px, calc((var(--h) - 2 * var(--row)) / 2)) 0; }
	/* hover and keyboard focus: the block empties to an outline. Hover only where there is a pointer: on a touch
	   screen :hover sticks after a tap, and the booking button (it opens a new tab) would come back emptied. */
	.btn:focus-visible { color: var(--accent); }
	.btn:focus-visible::before { background: var(--cut-line); outline: 1px solid var(--accent); outline-offset: -1px; }
	@media (hover: hover) {
		.btn:hover { color: var(--accent); }
		.btn:hover::before { background: var(--cut-line); outline: 1px solid var(--accent); outline-offset: -1px; }
	}
</style>
