<!-- src/routes/+page.svelte (home). Sections follow Figma v11: 00 Index, 01 Recent work, 02 Process, 03 Inquire. -->
<script lang="ts">
	import Button from '$lib/Button.svelte';
	import Section from '$lib/Section.svelte';
	import FeaturedWork from '$lib/FeaturedWork.svelte';
	import Contact from '$lib/Contact.svelte';
	import Seo from '$lib/Seo.svelte';
	import Figure from '$lib/Figure.svelte';
	import { STUDIO } from '$lib/contact';
	import { STEPS_LINE } from '$lib/process';

	let { data } = $props();
</script>

<Seo title="Wooten Tattoo · Cyberpunk Blackwork, Denver CO" description="Cyberpunk and biomechanical blackwork tattoos by Brad E. Wooten. Sleeves, back pieces and bodysuits at All Sacred Tattoo Studio in Wheat Ridge, Colorado, 15 minutes from downtown Denver." />

<main>
	<!-- HERO: the text box beside one photo that fills the first screen's height.
	     To change the photo, replace static/images/hero-figure.jpg and restart the dev server, which makes the small copy the page loads
	     (static/thumbs/hero-figure.webp). (Any size; a vertical photo of a body suits the
	     slot, since it is taller than wide on most screens) and update the alt text and caption below.
	     The photo is shown as it is. It arrives through the dither: a dithered copy sits on top and steps away. -->
	<Section tag="Index" id="hero">
		<!-- One heading in two voices: the name in the display face, as a signature, and what he does in the h3 face,
		     which reads at a glance. Both are inside the h1, so the page's main heading says who and what. -->
		<h1><span class="name">B.E.Wooten</span> <span class="what">Solid black cyberpunk tattoos</span></h1>
		<p>Sleeves to bodysuits. {STUDIO.city}.</p>
		<div class="actions">
			<Button href="/portfolio">See the work</Button>
		</div>
		{#snippet figure()}
			<Figure caption="FIG 00 · T01">
				<img class="photo" src="/thumbs/hero-figure.webp" fetchpriority="high"
					alt="A torso and both arms covered in solid black panels, split by lines of bare skin." />
				<img class="photo dither arrive" src="/thumbs/hero-figure.webp" alt="" aria-hidden="true" />
			</Figure>
		{/snippet}
	</Section>

	<Section tag="Recent work">
		<h3>Portfolio</h3>
		<p>
			Panel lines, greebles, plugsuit seams and organic circuitry, held together by a tribal structure
			that follows your muscle and bone. All of it solid black, and all of it drawn for one body.
		</p>
		<div class="actions"><Button href="/portfolio">All tattoos</Button></div>
		{#snippet after()}
			<div class="media"><FeaturedWork pieces={data.recent} /></div>
		{/snippet}
	</Section>

	<Section tag="Process" info={STEPS_LINE} compact>
		<h3>How it works</h3>
		<!-- FILLER (Claude) -->
		<p>
			It starts with a phone call. Then I draw the design for your body: rough shapes first, detail
			later. You see it long before tattoo day.
		</p>
		<div class="actions"><Button href="/appointments#expect">What to expect</Button></div>
	</Section>

	<Contact />
</main>

<style>
	.media { margin-top: calc(3 * var(--row)); }

	/* hero photo: its display is as tall as the first screen allows under the tag row (Section's --figure-h);
	   compact screens: under the text, 60% of the screen's height. The photo fills it, cropped from the centre. */
	main :global(#hero) { --figure-h: calc(100vh - var(--dock) - 4 * var(--row)); }
	@media (max-width: 1199px) {
		main :global(#hero) { --figure-h: 60vh; }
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
	.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
	/* the entrance: the dithered copy holds for half a second, then steps away in four */
	.arrive { animation: arrive 0.8s steps(4) 0.5s forwards; }
	@keyframes arrive { to { opacity: 0; } }
	@media (prefers-reduced-motion: reduce) {
		.arrive { display: none; }
	}
</style>
