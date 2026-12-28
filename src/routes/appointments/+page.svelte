<!-- src/routes/appointments/+page.svelte: the end of the booking path.
     The page answers "what happens, and how do I start?", and its first screen carries the whole answer: the
     title card is step 01 (the consult) with the booking button, and under it the steps that follow
     (lib/process.ts). Then How it works (the facts,
     with a photo), Questions, shared Contact. No prices, no dashboard link, no composition lock, the scan never a requirement.
     The copy has been through Brad's pass (Dec 2026). -->
<script lang="ts">
	import Section from '$lib/Section.svelte';
	import Figure from '$lib/Figure.svelte';
	import Button from '$lib/Button.svelte';
	import Contact from '$lib/Contact.svelte';
	import Seo from '$lib/Seo.svelte';
	import { BOOKING_URL, STUDIO, GUEST } from '$lib/contact';
	import { STEPS, STEPS_LINE } from '$lib/process';

	// What the title card doesn't already say (the consult, its length, the channel and pricing are up there), as five
	// short rows in the order a client meets them. Labels are 8 letters at most, so they fit the phone's label column.
	const FACTS = [
		['Design', 'Drawn for your body. You are welcome to sit in during the early stages.'],
		['Booking', 'You book your tattoo days yourself, after the conversation.'],
		['Sessions', 'A full day, about six hours. A sleeve usually takes 2 to 5 sessions.'],
		['Deposit', 'Holds each tattoo day; the rest is due at the end of the session.']
	];

	// Only what the facts table above doesn't already say. The first answer is Brad's own text (it was the "How I
	// schedule" section); the other three reuse his drafts.
	const QUESTIONS = [
		['When does a design get tattooed?', "I'm never in a rush to call a design finished. I rather like to wait to see where it wants to go later after the dust settles. But tattooing is not a thing you can toy with once things get real, and so a concise way to allow exploration while staying a path to viability must be met."],
		["I'm traveling. How does that work?", "We start from a photo of the area you want tattooed, or a 3D scan if you can make a quick visit. A loose concept is drawn over it and we settle on a direction before you book tattooing. Plan to arrive a day or so before your session if you wish to review it in person together."],
		['How do I reschedule?', 'At least 14 days ahead, through the client dashboard link which is sent after our consult. If you have trouble, contact me directly, not the shop.'],
		['How should I prepare?', "After the conversation you get my client guides: prep, health, mental preparation, what to wear, and aftercare."]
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

	<Section tag="How it works" compact>
		<h2 class="h3">How It Works</h2>
		<dl class="readout">
			{#each FACTS as [k, v]}<dt>{k}</dt><dd>{v}</dd>{/each}
			<dt>Where</dt><dd><a href={MAP} target="_blank" rel="noopener">{STUDIO.name}, {STUDIO.address}</a></dd>
			<!-- the next guest spot, while there is one (lib/contact.ts TRAVEL); Home's Travel section lists them all -->
			{#if GUEST}<dt>Guest</dt><dd>{GUEST.city}, {GUEST.dates}, at {GUEST.studio}. Book a consult the same way and mention {GUEST.city}.</dd>{/if}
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
		<h2 class="h3">Questions</h2>
		<div class="faq">
			{#each QUESTIONS as [q, a]}
				<details>
					<summary>{q}</summary>
					<p>{a}</p>
				</details>
			{/each}
		</div>
	</Section>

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

	.readout a { color: var(--accent); text-decoration: none; }
	/* questions: native expand/collapse, ASCII markers. A question is a control, so it is in the accent colour like
	   every link; its answer is body text, at full strength (dim grey read too dark over the page's busy background) */
	.faq { border-top: 1px solid var(--rule); }
	details { border-bottom: 1px solid var(--rule); }
	/* a question is a touch target in a stack of them, so it is drawn its full 2 rows (½ row above and below the
	   line; −1px: the rule below is part of the 2 rows) */
	summary { list-style: none; cursor: pointer; padding: calc(var(--row) / 2) 0 calc(var(--row) / 2 - 1px) calc(3 * var(--u)); position: relative; color: var(--accent); }
	summary::-webkit-details-marker { display: none; }
	summary::before { content: '+'; position: absolute; left: 0; color: var(--accent); }
	details[open] summary::before { content: '-'; }
	/* only where there is a pointer to hover with: on a touch screen :hover sticks after a tap, and the question
	   that was just opened would stay white */
	@media (hover: hover) { summary:hover { color: var(--text); } }
	details p { margin: 0 0 calc(var(--row) / 2) calc(3 * var(--u)); }
</style>
