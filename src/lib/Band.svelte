<!-- Band.svelte: the perimeter band. Wings (--wing wide) along the bottom, 45° bevels, centre along the top.
     Fills its parent; flip mirrors it for the footer. Phones/tablets: the left wing goes; the centre runs from the left
     edge to one bevel, down to the right wing (12u, holding [ MENU ] / the seal). -->
<script lang="ts">
	let { flip = false }: { flip?: boolean } = $props();
</script>

<div class="band" class:flip aria-hidden="true">
	<i class="wing"></i>
	<svg><line x1="0" y1="100%" x2="100%" y2="0" /></svg>
	<i class="mid"></i>
	<svg><line x1="0" y1="0" x2="100%" y2="100%" /></svg>
	<i class="wing"></i>
</div>

<style>
	.band { display: flex; width: 100%; height: 100%; }
	.flip { transform: scaleY(-1); }
	.wing { flex: none; width: var(--wing); border-bottom: 1px solid var(--rule); }
	.mid { flex: 1; border-top: 1px solid var(--rule); }
	svg { flex: none; width: var(--bevel); height: 100%; overflow: visible; }
	line { stroke: var(--rule); stroke-width: 1; }

	@media (max-width: 1199px) {
		.wing:first-child, svg:nth-child(2) { display: none; }
		.wing { width: calc(12 * var(--u)); }
	}
</style>
