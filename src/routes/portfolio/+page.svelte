<!-- routes/portfolio/+page.svelte: the flagship set first, in an order Brad chooses, then the archive: one section
     per genre (so the tape indexes them), each showing its first PREVIEW pieces with the rest behind "Show all".
     Which pieces are featured, genres, their order and how a photo is filed: +page.server.ts, lib/server/pieces.ts. -->
<script lang="ts">
	import Section from '$lib/Section.svelte';
	import Gallery from '$lib/Gallery.svelte';
	import Contact from '$lib/Contact.svelte';
	import CodecFace from '$lib/CodecFace.svelte';
	import Seo from '$lib/Seo.svelte';

	let { data } = $props();
	const count = (n: number) => `${String(n).padStart(3, '0')} ${n === 1 ? 'PIECE' : 'PIECES'}`;
</script>

<Seo title="Portfolio · Wooten Tattoo" description="Cyberpunk, optical, ornamental and biomechanical blackwork tattoos by Brad E. Wooten: sleeves, back pieces and bodysuits." />

<main>
	<!-- TITLE: a title card, not a page label (the visitor knows which page they opened). Brad's portrait as a codec
	     picture beside the name of the work in the largest type on the page, then what is here and where to jump.
	     "Tech-Noir Biomechanica" is Brad's own name for the work. The card runs the full width of the field. -->
	<Section tag="Portfolio" compact wide>
		<!-- desktop: portrait | name over the facts.  phones: portrait | facts (stacked, like a readout), name below. -->
		<div class="title">
			<CodecFace src="/thumbs/avatar-2.webp" alt="Brad Wooten, head turned to one side." focus="50% 35%" />
			<h1>Tech-Noir Biomechanica</h1>
			<ul class="facts">
				<li>{data.total} pieces</li>
				<li>{data.genres.length} genres</li>
				<li>Since 2007</li>
			</ul>
		</div>
		<nav class="jump" aria-label="Genres">
			{#each data.genres as g}<a href="#{g.slug}">{g.title} <span>{String(g.count).padStart(3, '0')}</span></a>{/each}
		</nav>
	</Section>

	<Section tag="Featured" id="featured" info={count(data.featured.length)} compact>
		<h3>Featured work</h3>
		{#snippet after()}
			<div class="wall"><Gallery images={data.featured} grid /></div>
		{/snippet}
	</Section>

	{#each data.genres as g (g.slug)}
		<Section tag={g.title} id={g.slug} info={count(g.count)} compact>
			<h3>{g.title}</h3>
			{#snippet after()}
				<div class="wall">
					<Gallery images={g.preview} feed={[...g.preview, ...g.rest]} grid />
					{#if g.rest.length}
						<details>
							<summary><span class="more">Show all {g.count}</span><span class="less">Show fewer</span></summary>
							<Gallery images={g.rest} feed={[...g.preview, ...g.rest]} />
						</details>
					{/if}
				</div>
			{/snippet}
		</Section>
	{/each}

	<!-- FILLER (Claude): lead line -->
	<Contact lead="See something close to what you have in mind?" />
</main>

<style>
	/* TITLE CARD. Desktop: the portrait (16u × 8 rows) on the left; beside it the name, with the facts on one line
	   under it. The name's size is set in u, so it shrinks with the desktop canvas and always fits the field.
	   Phones: the name is too long to sit beside the portrait, so the facts do (one per line, a readout), and the
	   name runs under both at full width. The genres are a two-column table of links there, one row each. */
	.title { display: grid; grid-template: 'face name' 1fr 'face facts' auto / auto 1fr; column-gap: calc(4 * var(--u)); row-gap: var(--row); --face-w: calc(16 * var(--u)); --face-h: calc(8 * var(--row)); }
	.title :global(.face) { grid-area: face; }
	.title h1 { grid-area: name; align-self: end; font-size: calc(7 * var(--u)); line-height: calc(3 * var(--row)); } /* 7u: "Biomechanica" fits beside the portrait on the 150u canvas */
	.facts { grid-area: facts; display: flex; gap: calc(2 * var(--u)); text-transform: uppercase; color: var(--dim); }
	.facts li + li::before { content: '·'; margin-right: calc(2 * var(--u)); }
	.jump { display: flex; flex-wrap: wrap; gap: 0 calc(4 * var(--u)); text-transform: uppercase; }
	.jump a { position: relative; color: var(--accent); text-decoration: none; }
	.jump a::after { content: ''; position: absolute; inset: var(--tap) 0; } /* 2-row touch target */
	.jump span { color: var(--dim); }
	@media (max-width: 1199px) {
		.title { grid-template: 'face facts' auto 'name name' auto / auto 1fr; column-gap: calc(2 * var(--u)); --face-w: calc(12 * var(--u)); --face-h: calc(6 * var(--row)); }
		/* "Biomechanica" fills the line: 8.6% of the screen on a phone, capped at 5.5u for the tablet's 60u-wide card */
		.title h1 { font-size: min(8.6vw, calc(5.5 * var(--u))); line-height: calc(2 * var(--row)); }
		.facts { flex-direction: column; justify-content: end; gap: 0; }
		.facts li + li::before { content: none; }
		.jump { display: grid; grid-template-columns: 1fr 1fr; gap: 0 calc(2 * var(--u)); border-top: 1px solid var(--rule); }
		.jump a { display: flex; justify-content: space-between; line-height: calc(2 * var(--row)); border-bottom: 1px solid var(--rule); }
		.jump a::after { content: none; } /* the row itself is 2 rows tall */
	}

	.wall { margin-top: calc(3 * var(--row)); }
	/* "Show all": a 2-row line under the preview, marked like the questions on Appointments (+ closed, - open) */
	summary { list-style: none; cursor: pointer; position: relative; padding: calc(var(--row) / 2) 0 calc(var(--row) / 2) calc(3 * var(--u)); color: var(--accent); text-transform: uppercase; }
	summary::-webkit-details-marker { display: none; }
	summary::before { content: '+'; position: absolute; left: 0; }
	details[open] summary::before { content: '-'; }
	details[open] summary { margin-bottom: var(--u); }
	.less, details[open] .more { display: none; }
	details[open] .less { display: inline; }
	/* Where the tape shows, the wall stops one gutter short of the tape's left edge (the same measure content keeps
	   from the left rule), instead of running under it. Tape left edge = edge + wing from the screen's right;
	   the frame already keeps inset-r (edge + 1px + gutter), so the rest is wing − 1px. */
	@media (min-width: 1200px) {
		.wall { margin-right: calc(var(--wing) - 1px); }
	}
</style>
