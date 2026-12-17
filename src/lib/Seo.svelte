<!-- Seo.svelte: a page's title, description and share card. One per page.
     The share image is the home hero for every page. SITE is the live domain (canonical and og URLs must be absolute). -->
<script lang="ts">
	import { page } from '$app/state';
	import { STUDIO, INSTAGRAM } from '$lib/contact';

	let { title, description, noindex = false }: { title: string; description: string; noindex?: boolean } = $props();

	const SITE = 'https://bradwooten.com';
	const url = $derived(SITE + page.url.pathname);

	// What Google reads to place the business on the map and in local results (schema.org). No prices, by design.
	const [street, town, region, zip] = STUDIO.address.match(/^(.*), (.*), (\w\w) (\d+)$/)!.slice(1);
	const business = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'TattooParlor',
		name: 'Wooten Tattoo',
		description: 'Solid black cyberpunk and biomechanical tattoos by Brad E. Wooten. Sleeves to bodysuits.',
		url: SITE,
		image: SITE + '/images/hero.jpg',
		founder: { '@type': 'Person', name: 'Brad E. Wooten', alternateName: 'B.E.Wooten' },
		address: { '@type': 'PostalAddress', streetAddress: street, addressLocality: town, addressRegion: region, postalCode: zip, addressCountry: 'US' },
		containedInPlace: { '@type': 'TattooParlor', name: STUDIO.name },
		areaServed: 'Denver, Colorado',
		sameAs: ['https://www.instagram.com/' + INSTAGRAM + '/', 'https://www.twitch.tv/bewooten']
	}).replace(/</g, '\\u003c');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}<meta name="robots" content="noindex" />{/if}
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Wooten Tattoo" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content="{SITE}/images/hero.jpg" />
	<meta name="twitter:card" content="summary_large_image" />
	{@html `<script type="application/ld+json">${business}</` + `script>`}
</svelte:head>
