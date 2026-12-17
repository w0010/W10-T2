<!-- src/routes/about/+page.svelte
     Structure from Figma v8 dossier (848:515) in the v11 system: name + dossier readout with the portrait in a display,
     Biography (Brad's text, COPY.md edits), Toolkit chart, shared Contact.
     Brad's own wording is kept; lines marked FILLER (Claude) need his OK. -->
<script lang="ts">
	import Section from '$lib/Section.svelte';
	import Figure from '$lib/Figure.svelte';
	import Contact from '$lib/Contact.svelte';
	import Button from '$lib/Button.svelte';
	import CodecFace from '$lib/CodecFace.svelte';
	import Seo from '$lib/Seo.svelte';
	import { STUDIO, INSTAGRAM } from '$lib/contact';
	import { STEPS_LINE } from '$lib/process';

	const DOSSIER = [
		['Callsign', 'B.E.WOOTEN'],
		['Est.', '2007 · New Orleans'],
		['Training', 'Gage Academy of Art, Seattle'],
		['Discipline', 'Figurative sculpture'],
		['Base', STUDIO.city],
		['Studio', STUDIO.name]
	];

	// knowledge / interest on 1–3, from Brad's old chart. React → Three.js / Svelte and 3D scanning are new (FILLER values).
	const TOOLKIT: [string, number, number][] = [
		['Life drawing', 3, 1],
		['Drafting', 2, 1],
		['Oil painting', 3, 1],
		['Graphic design', 3, 3],
		['Figurative sculpture', 2, 3],
		['Photography', 2, 3],
		['ZBrush', 1, 2],
		['3D scanning', 2, 3],
		['UI / UX design', 3, 3],
		['Three.js / Svelte', 2, 3]
	];
</script>

<Seo
	title="About · Wooten Tattoo"
	description="Brad E. Wooten has tattooed since 2007, trained in figurative sculpture at Gage Academy, and approaches tattoos as character design."
/>

<main>
	<Section tag="About" info="TECH-NOIR BIOMECHANICA">
		<h1 class="h2">Brad E. Wooten</h1>
		<!-- FILLER (Claude, from the v8 frame) -->
		<p>I approach tattoos as character design.</p>
		<dl class="readout">
			{#each DOSSIER as [k, v]}<dt>{k}</dt>
				<dd>{v}</dd>{/each}
			<dt>Instagram</dt>
			<dd>
				<a href="https://instagram.com/{INSTAGRAM}" target="_blank" rel="noopener">@{INSTAGRAM}</a>
			</dd>
			<dt>Twitch</dt>
			<dd><a href="https://twitch.tv/bewooten" target="_blank" rel="noopener">bewooten</a></dd>
		</dl>
		{#snippet figure()}
			<Figure caption="ID · B.E.WOOTEN · AT WORK">
				<!-- the same codec treatment as the portraits (CodecFace): this is Brad too, at work -->
				<div class="id">
					<CodecFace src="/thumbs/00 Brad Wooten Portrait.webp" alt="Brad Wooten tattooing a client's back, leaning in over the stencil." focus="50% 50%" />
				</div>
			</Figure>
		{/snippet}
	</Section>

	<Section tag="Biography" compact spread>
		<div class="cols">
			<div class="col">
				<p>
					I've been drawing for about as long as I have been speaking. In my youth, I focused on
					illustrating anatomy, robotic design, and architecture with various mediums. I initially
					planned to make a career in worldbuilding and game design, and this led me to consider
					tattoos through the lens of character design. As such, I make considerations far beyond
					the immediate project and help develop the client's end game to future-proof the work into
					the context of their "character."
				</p>
				<p>
					In 2007, I began tattooing in New Orleans. In 2015, I went to the Gage Academy of Art in
					Seattle under Michael Magrath for figurative sculpture. I find great joy in using
					procedural techniques with computers combined with live observation of the body's natural
					shape and tendencies to achieve novel styles of tattoo design that fit the body's anatomy.
				</p>
			</div>
			<div class="col">
				<p>
					The three-dimensionality of tattoos and their living nature put them in an exceedingly
					unique place among other mediums. It can change the body's appearance like sculpting can,
					creating an illusion of angularity or curvature. It can make anew or reclaim the body for
					the client.
				</p>
				<p>
					I hold a core tenet of no compromise to find ideal life-long solutions for clients. Any
					unknowns will be ground to dust in the process of elimination by creating and examining a
					surplus of ideas to ensure no stone is left unturned. The client can participate in the
					design, and I collaborate comfortably.
				</p>
				<p>
					Tattoos can transform people. Honoring this truth is the most critical practice of my
					work, so my policy is to treat each new project as if it were my best work yet.
				</p>
			</div>
		</div>
	</Section>

	<!-- From the Workflow page (parked: routes/workflow/Draft.svelte, to return with the scanning app) -->
	<Section tag="Method" id="method" info={STEPS_LINE}>
		<h3>Made One With The Body</h3>
		<p>
			The body influences the appearance of the tattoo as much as the tattoo influences the perception of the
			body. For tattoos that link is inseparable, so making the two complement one another is one of my highest
			priorities.
		</p>
		<div class="actions"><Button href="/appointments#expect">What to expect</Button></div>
		{#snippet figure()}
			<div class="reel">
				<Figure caption="FIG 02 · PROCESS REEL">
					<!-- ponytail: no captions yet; the reel has a voice-over, so it needs a .vtt of it (a11y) -->
					<!-- svelte-ignore a11y_media_has_caption -->
					<video controls preload="metadata" width="1080" height="1920">
						<source src="/ReelOne_(withVO).mp4" type="video/mp4" />
					</video>
				</Figure>
			</div>
		{/snippet}
	</Section>

	<Section tag="Toolkit" info="JUST FOR FUN" compact spread>
		<div class="cols">
			<div class="col">
				<h3>Toolkit</h3>
				<p>
					Outside of tattooing, this chart shows my creative interests and what I am comfortable with.
					Though it's just for fun, you can use it to consider how your idea might overlap with mine.
				</p>
				<!-- FILLER (Claude) -->
				<p>
					Outside the shop I work in the same tools game artists use: ZBrush, 3D scanning, UI design and
					front end code. I built this site myself. When I'm not tattooing, I'm building ProtoMech, a
					mech game in Unreal Engine.
				</p>
			</div>
			<div class="col">
				<ul class="meters">
					{#each TOOLKIT as [name, known, interest]}
						<li aria-label="{name}: experience {known} of 3, interest {interest} of 3">
							<span>{name}</span>
							<i class="track" aria-hidden="true"><i class="lit" style="--k: {known}; --o: {[0.3, 0.6, 1][interest - 1]}" class:hot={interest === 3}></i></i>
						</li>
					{/each}
				</ul>
				<p class="micro dim key">LENGTH = EXPERIENCE · BRIGHTNESS = INTEREST</p>
			</div>
		</div>
	</Section>

	<!-- FILLER (Claude): lead line -->
	<Contact lead="If this sounds like your kind of artist, let's talk." />
</main>

<style>
	/* Biography (desktop): two columns with a rule between them, like a printed spread, in a box centred on the
	   screen (Section's `spread`, which also sets the width). 4u of air each side of the rule.
	   Compact: one column, no rule. */
	.col > :global(*) {
		margin: 0;
	}
	.col > :global(* + *) {
		margin-top: var(--row);
	}
	@media (min-width: 1200px) {
		.cols {
			display: grid;
			grid-template-columns: 1fr 1fr;
		}
		.col:first-child { padding-right: calc(4 * var(--u)); }
		.col + .col { padding-left: calc(4 * var(--u)); border-left: 1px solid var(--rule); }
	}
	@media (max-width: 1199px) {
		.col + .col { margin-top: var(--row); }
	}

	/* The reel is vertical (9:16), so its display takes the video's shape instead of the wide default slot
	   (Section's --figure-h): the brackets sit on the video's own corners, beside the text box.
	   Desktop: as tall as a screen allows under the tag row, at most 36 rows.
	   Compact: under the text, the column's full width, at most 80% of the screen's height. */
	main :global(#method) { --figure-h: auto; }
	.reel { aspect-ratio: 9 / 16; height: min(calc(100vh - var(--dock) - 4 * var(--row)), calc(36 * var(--row))); }
	video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
	@media (max-width: 1199px) {
		.reel { height: auto; width: min(100%, calc(80vh * 9 / 16)); }
	}

	/* the title picture fills its display. CodecFace takes its size as lengths, and scales its soft edge from its
	   width, so the display is made a container and the size given in its units (100cqw × 100cqh). */
	/* --face-tone: this photo is a dark room and a black shirt; the portraits' stretch sent most of it to the floor.
	   Brighter, with almost no added contrast, keeps the shadows open (the shirt, the arm, the room read) while the
	   shirt stays the darkest thing in the picture. */
	.id { position: absolute; inset: 0; container-type: size; --face-w: 100cqw; --face-h: 100cqh; --face-tone: brightness(1.35) contrast(1.05); }

	/* Toolkit: one meter per skill, like a console's LED level bars. Two readings on one bar (Brad's old chart):
	   LENGTH = experience (1–3 → 6, 12 or 18 cells lit of 18), BRIGHTNESS = interest (dim, mid, full; full also glows).
	   Cells are drawn by a repeating gradient sized as a share of the bar, so the lit cells sit exactly on the
	   track's cells at any width. */
	.meters { display: grid; row-gap: calc(var(--row) / 2); }
	.meters li { display: grid; grid-template-columns: calc(22 * var(--u)) 1fr; align-items: center; }
	.track,
	.lit { display: block; height: calc(var(--row) / 2); background: linear-gradient(90deg, currentColor calc(100% - 2px), transparent 0) 0 0 / calc(100% / var(--cells)) 100%; }
	.track { --cells: 18; position: relative; color: rgb(77 120 111 / 0.3); }
	.lit { --cells: calc(var(--k) * 6); width: calc(var(--k) / 3 * 100%); color: var(--accent); opacity: var(--o); }
	.lit.hot { filter: drop-shadow(0 0 4px var(--accent)); }
	/* the bars count up, cell by cell, as the chart scrolls into view (where the browser supports it) */
	@supports (animation-timeline: view()) {
		.lit { animation: fill steps(18) both; animation-timeline: view(); animation-range: entry 0% cover 15%; }
		@keyframes fill { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
	}
</style>
