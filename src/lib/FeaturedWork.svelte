<!-- FeaturedWork.svelte: the Recent work wall (Figma v11: 5×2 at widescreen). The masonry/brick layout is for the gallery.
     Columns follow the wall's own width (container query), and only full rows are shown:
       phone  < 560px   2 × 3     tablet ≥ 560  3 × 2     ≥ 880  4 × 2
       wide   ≥ 1200    5 × 2     ultrawide ≥ 2100  6 × 2
     Tiles are 6:7 (Figma 305×357) with a 1u gap. Each tile is a reticle target. -->
<script lang="ts">
	// The pieces come from routes/+page.server.ts (the newest tattoos). code: the piece's name, or its date.
	let { pieces }: { pieces: { src: string; code: string }[] } = $props();
</script>

<div class="wall">
	<ul>
		{#each pieces as p}
			<li data-tgt={p.code}>
				<!-- low priority: on a phone these sit just under the first screen and would compete with the hero photo -->
				<img src={p.src} alt="Tattoo by B.E. Wooten, {p.code}" loading="lazy" decoding="async" fetchpriority="low" />
				<span class="code">{p.code}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.wall { container-type: inline-size; }
	ul {
		--cols: 2;
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: var(--u);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li { position: relative; aspect-ratio: 6 / 7; overflow: hidden; background: var(--glass); }
	img { width: 100%; height: 100%; object-fit: cover; }
	.code {
		position: absolute;
		left: 0;
		bottom: 0;
		padding: 0 var(--u);
		background: var(--glass);
		backdrop-filter: blur(8px);
	}

	/* full rows only */
	li:nth-child(n + 7) { display: none; }
	@container (min-width: 560px) {
		ul { --cols: 3; }
	}
	@container (min-width: 880px) {
		ul { --cols: 4; }
		li:nth-child(n + 7) { display: block; }
		li:nth-child(n + 9) { display: none; }
	}
	@container (min-width: 1200px) {
		ul { --cols: 5; }
		li:nth-child(n + 9) { display: block; }
		li:nth-child(n + 11) { display: none; }
	}
	@container (min-width: 2100px) {
		ul { --cols: 6; }
		li:nth-child(n + 11) { display: block; }
	}
</style>
