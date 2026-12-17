<!-- routes/workflow/+page.svelte
     Framework: hero, one Section per step (text box + Figure display), shared Contact.
     STEPS is the single source: rename, reorder, add or drop a step here. The steps describe roughly what happens,
     not a contract (no hard composition lock). Wording is Brad's (old flowchart + method carousel); entries marked
     filler: true are Claude's and need Brad's OK. Each figure's `state` names its future render state of the one form
     (scan point cloud → … → solid black), for the 3D pass. -->
<script lang="ts">
	import Section from '$lib/Section.svelte';
	import Figure from '$lib/Figure.svelte';
	import PixelText from '$lib/PixelText.svelte';
	import Contact from '$lib/Contact.svelte';

	type Step = { tag: string; title: string; text: string[]; info: string; state: string; filler?: boolean };

	const STEPS: Step[] = [
		{
			tag: 'Consult',
			title: "What's on your mind?",
			info: 'PHONE OR GOOGLE MEET · NO COMMITMENT',
			state: 'INPUTS · scattered points',
			text: [
				"Whether you know exactly what you want, or don't have a clue, we begin with a simple phone call. In it, we'll discuss what's on your mind, no commitment necessary. I wish only to help people find their ideal solution, even if that means taking a different direction.",
				"If you're traveling here to get tattooed, we work out the design remotely first, so we have a solid plan before you arrive."
			]
		},
		{
			tag: 'Fit',
			title: 'Fitting the body',
			info: 'PHOTOS · FREEHAND · 3D SCAN WHEN IT HELPS',
			state: 'THE FORM · scan point cloud',
			filler: true,
			text: [
				'Everything is drawn for one body: over photos of the area, freehand on the skin, or, for large wraparound work, on a 3D scan of you, which lets a design wrap all the way around with an anatomically tight fit.'
			]
		},
		{
			tag: 'Silhouette',
			title: 'Flow first',
			info: 'SIT IN IF YOU LIKE',
			state: 'GESTURE · strokes over the form',
			text: [
				'Raw compositions are explored. The goal is to use simple shapes to establish flow and explore all possible varieties of it. This is the equivalent to gesture drawing, the first critical step to an energetic finished work. It is rough, and raw.'
			]
		},
		{
			tag: 'Draft',
			title: 'Bringing it to life',
			info: 'CONTINUE, OR TRY A NEW IDEA',
			state: 'VALUE · soft shading',
			text: [
				"After selecting a flow, the sketch is brought to life with some precision edges, pattern sampling, and value painting. It's not as sharp as the tattoo will be, but it creates the illusion of a finished product. Here is where we decide to continue development, or to try a new idea."
			]
		},
		{
			tag: 'Develop',
			title: 'Development',
			info: 'YOU SEE IT LONG BEFORE THE TATTOO',
			state: 'LINE · dense linework',
			text: [
				"You'll see the design long before you get tattooed, and many pieces of potential design along the way. I design by process of elimination, leaving no stone unturned."
			]
		},
		{
			tag: 'Tattoo',
			title: 'Stencil, then tattoo',
			info: 'STENCIL TESTED ON THE SKIN',
			state: 'SOLID · finished blackwork',
			filler: true,
			text: [
				'The stencil is tested on the skin for fit before we begin, and adjusted by hand where the body asks for it. Then we tattoo.'
			]
		}
	];
	const fig = (i: number) => `FIG ${String(i + 1).padStart(2, '0')}`;
</script>

<svelte:head>
	<title>Workflow · Wooten Tattoo</title>
	<meta name="description" content="How a Brad Wooten tattoo is designed: from the first conversation to the stencil, drawn for one body." />
</svelte:head>

<main>
	<Section tag="Workflow" info={STEPS.map((s) => s.tag).join(' · ').toUpperCase()}>
		<h1 class="h2">Workflow</h1>
		<p>Made one with the body.</p>
		<p>
			The body influences the appearance of the tattoo as much as the tattoo influences the perception of the
			body. For tattoos that link is inseparable, so making the two complement one another is one of my highest
			priorities.
		</p>
		<!-- FILLER (Claude): needs Brad's OK -->
		<p>
			Twenty years in, the steps stay the same. Some projects are planned down to the session; others come
			together in the moment, on the skin. Either way, you're part of it.
		</p>
	</Section>

	{#each STEPS as s, i (s.tag)}
		<Section tag={s.tag} info={s.info} compact>
			<PixelText text={s.title.toUpperCase()} />
			{#each s.text as t}<p>{t}</p>{/each}
			{#snippet figure()}
				<Figure caption="{fig(i)} · {s.tag.toUpperCase()} · {s.state}" />
			{/snippet}
		</Section>
	{/each}

	<!-- FILLER (Claude): lead line -->
	<Contact lead="That's the process. It starts with a conversation." />
</main>
