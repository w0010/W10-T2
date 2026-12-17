<!-- Flowchart.svelte -->
<script lang="ts">
	// Edit the process here. `lock` marks the client sign-off step.
	const steps: { title: string; text?: string; lock?: boolean }[] = [
		{ title: 'Phone consult', text: 'Goals, reference exchange, ideation.' },
		{
			title: '3D scan',
			text: 'You are scanned into 3D in order to create a seamless 360-degree wrapping design, discarding the inaccurate and uncertain process of drawing over photographs of you. This enables an anatomically very tight fit, getting even closer to a natural “born with it” kind of aesthetic, which is one of the most important factors to me in every design I have ever made.'
		},
		{
			title: 'Silhouette',
			text: 'Raw compositions are explored. The goal is to use simple shapes to establish flow and explore all possible varieties of it. This is the equivalent to gesture drawing, the first critical step to an energetic finished work. It is rough, and raw.'
		},
		{
			title: 'Draft',
			text: 'After selecting a flow, the sketch is brought to life with some precision edges, pattern sampling, and value painting. It’s not as sharp as the tattoo will be, but it creates the illusion of a finished product. Here is where we make a decision to continue development, or to try a new idea. Who knows, maybe we’ll come back around to this one after some exploration!'
		},
		// Review, Development, Stencil: Claude's filler from CLAUDE.md, rewrite.
		{
			title: 'Review',
			text: 'You sign off on the composition. This is the composition lock: from here I develop the design solo and send you progress updates.',
			lock: true
		},
		{
			title: 'Development and finalization',
			text: 'Detail rendering on your scanned form. Tattooing is scheduled.'
		},
		{
			title: 'Stencil',
			text: 'Because we designed in 3D, the stencil follows your body as designed. It is tested on the skin for fit before we begin.'
		},
		{ title: 'Tattoo' }
	];
</script>

<ol class="flowchart">
	{#each steps as step}
		<li class:lock={step.lock}>
			<h4>{step.title}</h4>
			{#if step.text}<p>{step.text}</p>{/if}
		</li>
	{/each}
</ol>

<style>
	.flowchart {
		--gap: 4rem;
		--arrow-x: 50%; /* arrow position within each card */
		display: flex;
		flex-direction: column;
		gap: var(--gap);
		list-style: none;
		margin: 0 auto;
		max-width: 900px;
		padding: var(--padding) var(--margin);
	}

	li {
		backdrop-filter: blur(8px);
		border: 1px solid var(--text-color);
		color: var(--text-color);
		display: flex;
		flex-direction: column;
		gap: 1.2em;
		padding: calc(var(--padding) * 0.9) var(--padding);
		position: relative;
	}

	li :is(h4, p) {
		line-height: 1.5em;
		margin: 0;
	}

	li.lock {
		background: var(--bg-color2);
		border-width: 3px;
	}

	/* Arrow to the next step: line (::after) + head (::before) */
	li:not(:last-child)::after {
		background: var(--text-color);
		content: '';
		height: var(--gap);
		left: var(--arrow-x);
		position: absolute;
		top: 100%;
		width: 1px;
	}

	li:not(:last-child)::before {
		border: solid var(--text-color);
		border-width: 0 1px 1px 0;
		content: '';
		height: 10px;
		left: var(--arrow-x);
		position: absolute;
		top: calc(100% + var(--gap) - 7px);
		transform: translateX(-50%) rotate(45deg);
		width: 10px;
	}

	/* Desktop: zigzag. Cards are 60% wide, so the container's center line
	   sits at 5/6 of a left card and 1/6 of a right card. Arrows run down that line. */
	@media (min-width: 769px) {
		li {
			width: 60%;
		}
		li:nth-child(odd) {
			--arrow-x: 83.33%;
		}
		li:nth-child(even) {
			--arrow-x: 16.67%;
			align-self: flex-end;
		}
	}
</style>
