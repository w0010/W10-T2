<!-- src/routes/+page.svelte (home). Sections: 00 Start, 01 Portfolio, 02 Process, 03 Contact. -->
<script lang="ts">
	import Button from '$lib/Button.svelte';
	import Section from '$lib/Section.svelte';
	import FeaturedWork from '$lib/FeaturedWork.svelte';
	import Contact from '$lib/Contact.svelte';
	import Seo from '$lib/Seo.svelte';
	import Figure from '$lib/Figure.svelte';
	import { STUDIO } from '$lib/contact';
	import Travel from '$lib/Travel.svelte';
	import { STEPS_LINE } from '$lib/process';

	let { data } = $props();
	// the hero photo in three widths (scripts/thumbs.mjs makes them); the browser picks by the slot's width on its
	// screen (a phone's 3x screen takes the 1200). The slot is the column's
	// full width on compact screens and about 40% of the screen beside the text box on desktop
	const HERO_SET = '/thumbs/hero-figure.s.webp 800w, /thumbs/hero-figure.m.webp 1200w, /thumbs/hero-figure.webp 1800w';
	const HERO_SIZES = '(max-width: 1199px) 100vw, 45vw';
</script>

<svelte:head>
	<!-- the hero photo is the largest thing on the first screen: fetch it before the scripts -->
	<link rel="preload" as="image" imagesrcset={HERO_SET} imagesizes={HERO_SIZES} fetchpriority="high" />
</svelte:head>

<Seo title="Wooten Tattoo · Cyberpunk Blackwork, Denver CO" description="Cyberpunk and biomechanical blackwork tattoos by Brad E. Wooten. Sleeves, back pieces and bodysuits at All Sacred Tattoo Studio in Wheat Ridge, Colorado, 15 minutes from downtown Denver." />

<main>
	<!-- HERO: the text box and one photo. Desktop: side by side. Phones and tablets: the photo first, then the text.
	     The photo's slot is 4:3 on every screen, so use a landscape photo (4:3 shows whole; other shapes are cropped
	     from the centre).
	     To change the photo, replace static/images/hero-figure.jpg and restart the dev server, which makes the small
	     copy the page loads (static/thumbs/hero-figure.webp), and update the alt text and caption below.
	     The photo is shown as it is, at once on the first load (the text forms out of characters around it). -->
	<Section tag="Start" id="hero">
		<!-- One heading in two voices: the name in the display face, as a signature, and what he does in the h3 face,
		     which reads at a glance. Both are inside the h1, so the page's main heading says who and what. -->
		<h1><span class="name">B.E.Wooten</span> <span class="what">Solid black cyberpunk tattoos</span></h1>
		<!-- no button here: what comes next is right below (Travel, while there is a trip; then Recent work, which
		     has the portfolio button) -->
		<p>Sleeves to bodysuits. {STUDIO.city}.</p>
		{#snippet figure()}
			<Figure caption="FIG 00 · T01">
				<img class="photo" src="/thumbs/hero-figure.webp" srcset={HERO_SET} sizes={HERO_SIZES} fetchpriority="high"
					alt="A torso and both arms covered in solid black panels, split by lines of bare skin." />
			</Figure>
		{/snippet}
	</Section>

	<Travel />

	<Section tag="Portfolio">
		<h2 class="h3">Recent work</h2>
		<p>
			Designs that follow your muscle and bone. All of it drawn for one body.
		</p>
		<!-- the button comes after the photos: you look first, then it offers the rest -->
		{#snippet after()}
			<div class="media"><FeaturedWork pieces={data.recent} /></div>
			<div class="actions more"><Button href="/portfolio">All tattoos</Button></div>
		{/snippet}
	</Section>

	<Section tag="Process" info={STEPS_LINE} compact>
		<h2 class="h3">How it works</h2>
		<p>
			It starts with a phone call. Then I draw the design for your body: rough shapes first, detail
			later.
		</p>
		<div class="actions"><Button href="/appointments#expect">What to expect</Button></div>
	</Section>

	<Contact />
</main>

<style>
	.media { margin-top: calc(3 * var(--row)); }
	.more { margin-top: calc(2 * var(--row)); }

	/* hero photo: 4:3 on phones and ordinary desktops, so one landscape photo shows whole on both.
	   Desktop: beside the text box, the column's full width, never taller than the first screen allows.
	   Phones and tablets: it comes first, the column's full width (at most 45% of the screen's height, which only a
	   tablet reaches), so the name and the line under it still land on the first screen; 2 rows of air, then the text. */
	main :global(#hero) { --figure-h: auto; }
	/* width: 100% keeps it the column's full width where the height cap bites (an ultrawide screen): the slot turns
	   panoramic there and the photo is cropped top and bottom, instead of the slot shrinking and leaving a void */
	main :global(#hero > .figure) { width: 100%; aspect-ratio: 4 / 3; max-height: calc(100vh - var(--dock) - 4 * var(--row)); }
	@media (max-width: 1199px) {
		main :global(#hero > .figure) { order: -1; max-height: 45vh; margin: 0 0 calc(2 * var(--row)); }
		/* as tall as its content, not a full screen: the next section (Travel, or Recent work) starts right under the
		   line, on the first screen of a tall phone */
		main :global(#hero) { min-height: 0; }
		/* the button under the photos: the column's full width, like the Contact button (cut back to whole characters
		   where the browser can, so its edge is on the grid) */
		.more { width: 100%; }
		@supports (width: round(1px, 1px)) { .more { width: round(down, 100%, var(--u)); } }
		.more :global(.btn) { flex: 1; text-align: center; }
	}
	/* the name: 6u tall, a touch under the standard title size; on narrow phones it shrinks to stay on one line, and
	   stays larger than the line under it. The second line is set as an h3 (app.css). */
	h1 { font-size: min(calc(6 * var(--u)), 11vw); }
	.name, .what { display: block; }
	.what {
		margin-top: var(--row);
		text-wrap: balance; /* no single word left on the last line */
		font-family: var(--font-heading); font-size: calc(1.5 * var(--row)); line-height: calc(2 * var(--row));
		text-transform: uppercase; letter-spacing: var(--track-heading);
	}
	.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }</style>
