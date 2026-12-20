<!-- routes/+error.svelte: the page for an address that doesn't exist (and any other error). Static build: it is
     written out as build/404.html, which the host serves for unknown addresses (svelte.config.js, wrangler.jsonc).
     Old Squarespace addresses mostly redirect (static/_redirects); this catches the rest.
     FILLER (Claude): the copy below. -->
<script lang="ts">
	import { page } from '$app/state';
	import Section from '$lib/Section.svelte';
	import Button from '$lib/Button.svelte';
	import Seo from '$lib/Seo.svelte';
	import { BOOKING_URL } from '$lib/contact';

	const missing = $derived(page.status === 404);
</script>

<Seo title="{missing ? 'Not found' : 'Error'} · Wooten Tattoo" description="This page doesn't exist." noindex />

<main>
	<Section tag={missing ? 'Not found' : 'Error'}>
		<p class="micro dim">ERROR {page.status} · {missing ? 'NO SIGNAL' : 'SIGNAL LOST'}</p>
		<h1 class="err">{missing ? 'Nothing here' : 'Something broke'}</h1>
		{#if missing}
			<p>This page doesn't exist, or it moved when the site was rebuilt. The work is all in the portfolio.</p>
		{:else}
			<p>The page couldn't load. Try again in a moment, or start from the portfolio.</p>
		{/if}
		<div class="actions">
			<Button href="/portfolio">See the work</Button>
			<Button href={BOOKING_URL}>Book a consult</Button>
		</div>
	</Section>
</main>

<style>
	/* the heading in the Georgia heading face, at a size halfway between a page title (the .h2 size, which About
	   and Appointments use) and a section heading (the .h3 size), worked out from the two (app.css), so it stays
	   halfway at every width: 50px at full size */
	.err {
		font-family: var(--font-heading);
		font-size: calc((clamp(26px, 7vw, 64px) + min(calc(1.5 * var(--row)), 9.4vw)) / 2);
		text-transform: uppercase;
		letter-spacing: var(--track-heading);
	}
</style>
