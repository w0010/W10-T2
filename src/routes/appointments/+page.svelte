<!-- src/routes/appointments/+page.svelte: the end of the booking path.
     The page answers "what happens, and how do I start?", and its first screen carries the whole answer: the
     title card is step 01 (the consult) with the booking button, and under it the steps that follow
     (lib/process.ts). Then How it works (the facts,
     with a photo), Questions, shared Contact. No prices, no dashboard link, no composition lock, the scan never a requirement.
     Brad's own wording is kept where it still fits; lines marked FILLER (Claude) need his OK. -->
<script lang="ts">
	import Section from '$lib/Section.svelte';
	import Figure from '$lib/Figure.svelte';
	import Button from '$lib/Button.svelte';
	import Contact from '$lib/Contact.svelte';
	import Seo from '$lib/Seo.svelte';
	import { BOOKING_URL, STUDIO } from '$lib/contact';
	import { STEPS, STEPS_LINE } from '$lib/process';

	const FACTS = [
		['First step', 'A free 30-minute conversation'],
		['Channel', 'Phone or Google Meet'],
		['Pricing', 'Discussed in the conversation'],
		['Design', 'Drawn for your body, with your input throughout'],
		['Sit-in', 'Welcome during the early design stages'],
		['Tattoo days', 'Booked by you, after the conversation'],
		['Session', 'A full day, about seven hours'],
		['Large pieces', 'A sleeve usually takes 2 to 5 sessions'],
		['Deposit', 'Holds each tattoo day; the rest is due at the end of the session']
	];

	// Only what the facts table above doesn't already say. The first answer is Brad's own text (it was the "How I
	// schedule" section); its question, and the other three items, are FILLER (Claude) reusing Brad's drafts.
	const QUESTIONS = [
		['When does a design get tattooed?', "I often don't care when a design I'm working on will get tattooed, because I value reworking designs as time goes on. I've only ever known time to improve designs if careful, and so I'm never in a rush to call a design finished. I rather like to wait to see where it wants to go later after the dust settles. But tattooing is not a thing you can toy with once things get real, and so a concise way to allow exploration while staying a path to viability must be met."],
		["I'm traveling. How does that work?", "We start from a photo of the area you want tattooed. A loose concept is drawn over it and we settle on a direction before you book travel. Plan to arrive a few days before your sessions so we can finish the design together."],
		['How do I reschedule?', 'At least 14 days ahead, through the client area you get after the conversation. If you have trouble, contact me directly, not the shop.'],
		['How should I prepare?', "After the conversation you get my client guides: prep, numbing, what to wear, and aftercare."]
	];

	const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${STUDIO.name}, ${STUDIO.address}`)}`;
</script>

<Seo title="Appointments · Wooten Tattoo" description="Every tattoo starts with a free 30-minute conversation with Brad Wooten, by phone or Google Meet. All Sacred Tattoo Studio in Wheat Ridge, Colorado, 15 minutes from downtown Denver." />

<main>
	<!-- The title card IS step 01: booking the consult is the first step, so the card carries its number and its text
	     (Brad's, from lib/process.ts), then the practical facts and the button. The steps that follow it, 02 on,
	     run under the card. -->
	<Section tag="Appointments">
		<p class="step"><i aria-hidden="true"></i><b>01 {STEPS[0].name}</b> <span class="dim">· START HERE</span></p>
		<h1 class="h2">Book a consult</h1>
		<p>{STEPS[0].text}</p>
		<p>It's free: 30 minutes, by phone or Google Meet. Pricing is discussed there, based on your project.</p>
		<div class="actions"><Button href={BOOKING_URL}>Book a consult</Button></div>
		{#snippet after()}
			<!-- what happens after it. #expect: Home and About link here -->
			<ol class="stops" id="expect" start="2">
				{#each STEPS.slice(1) as { name, text }, i}
					<li>
						<i aria-hidden="true"></i>
						<b>{String(i + 2).padStart(2, '0')} {name}</b>
						<span>{text}</span>
					</li>
				{/each}
			</ol>
			<p class="micro dim note">ROUGHLY WHAT HAPPENS: NOT A CONTRACT</p>
		{/snippet}
	</Section>

	<Section tag="How it works" info="NO PRICES HERE: THEY DEPEND ON THE PROJECT" compact>
		<h3>How It Works</h3>
		<dl class="readout">
			{#each FACTS as [k, v]}<dt>{k}</dt><dd>{v}</dd>{/each}
			<dt>Where</dt><dd><a href={MAP} target="_blank" rel="noopener">{STUDIO.name}, {STUDIO.address}</a></dd>
		</dl>
		<!-- the page's one picture: the thing being booked. To change it, replace static/images/appointments-figure.jpg
		     and restart the dev server (it makes the small copy the page loads) -->
		{#snippet figure()}
			<Figure caption="FIG 01 · SLEEVE · 2019">
				<img class="photo" src="/thumbs/appointments-figure.webp" loading="lazy"
					alt="A full sleeve of black scale-like bands running from shoulder to wrist, seen from the side." />
			</Figure>
		{/snippet}
	</Section>

	<Section tag="Questions" compact>
		<h3>Questions</h3>
		<div class="faq">
			{#each QUESTIONS as [q, a]}
				<details>
					<summary>{q}</summary>
					<p>{a}</p>
				</details>
			{/each}
		</div>
	</Section>

	<!-- FILLER (Claude): lead line -->
	<!-- pitch off: this page's first screen already carries that sentence; here only the lead and the button -->
	<Contact lead="Still have questions? Ask them in the conversation." pitch={false} />
</main>

<style>
	/* the step marker on the title card: the same diamond and label the steps below use, filled (this is the step
	   you are on) */
	.step { position: relative; padding-left: calc(2 * var(--u)); text-transform: uppercase; }
	.step i { position: absolute; left: 0; top: calc(var(--row) / 2 - 4px); width: 8px; height: 8px; background: var(--accent); border: 1px solid var(--accent); rotate: 45deg; }
	.step b { font-style: normal; color: var(--accent); }

	/* the steps after it, under the title card: cells of at least 26u, as many across as fit (three on a laptop).
	   Where the tape shows they stop a gutter short of it (text never runs under the tape). */
	.stops {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(26 * var(--u))), 1fr));
		gap: calc(2 * var(--row)) calc(4 * var(--u));
		margin: calc(2 * var(--row)) 0 0;
		padding: 0;
		list-style: none;
	}
	@media (min-width: 1200px) {
		.stops { margin-right: calc(var(--wing) - 1px); }
	}
	.stops li { position: relative; display: grid; align-content: start; padding-top: var(--row); }
	.stops i { position: absolute; top: calc(var(--row) / 4); left: 0; width: 8px; height: 8px; border: 1px solid var(--accent); rotate: 45deg; }
	.stops b { font-style: normal; text-transform: uppercase; color: var(--accent); }
	.note { margin: var(--row) 0 0; }
	/* the title on one line (the box widens a little to hold it), so the steps start higher: on a laptop screen the
	   first row of steps is in view with the second row's headings showing under it */
	@media (min-width: 1200px) {
		h1 { white-space: nowrap; }
	}
	.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

	/* questions: native expand/collapse, ASCII markers */
	.faq { border-top: 1px solid var(--rule); }
	details { border-bottom: 1px solid var(--rule); }
	/* a question is a touch target in a stack of them, so it is drawn its full 2 rows (½ row above and below the
	   line; −1px: the rule below is part of the 2 rows) */
	summary { list-style: none; cursor: pointer; padding: calc(var(--row) / 2) 0 calc(var(--row) / 2 - 1px) calc(3 * var(--u)); position: relative; }
	summary::-webkit-details-marker { display: none; }
	summary::before { content: '+'; position: absolute; left: 0; color: var(--accent); }
	details[open] summary::before { content: '-'; }
	summary:hover { color: var(--accent); }
	details p { margin: 0 0 calc(var(--row) / 2) calc(3 * var(--u)); color: var(--dim); }
</style>
