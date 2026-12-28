<!-- Travel.svelte: the guest spots (lib/contact.ts TRAVEL), as a section of their own: one row per trip, and the
     booking button. Renders nothing while the list is empty. #travel: the status box, the phone menu and the line
     under the home headline link here. -->
<script lang="ts">
	import Section from './Section.svelte';
	import Button from './Button.svelte';
	import { TRAVEL, BOOKING_URL } from '$lib/contact';
</script>

{#if TRAVEL.length}
	<!-- info line: FILLER (Claude), for Brad's OK -->
	<Section tag="Travel" id="travel" info="Designed remotely · Tattooed on site" compact>
		<h2 class="h3">{TRAVEL.length > 1 ? 'Guest spots' : 'Guest spot'}</h2>
		<dl class="readout">
			{#each TRAVEL as { city, dates, studio }}<dt>{city}</dt><dd>{dates}, {studio}</dd>{/each}
		</dl>
		<p>Days are limited.</p>
		<div class="actions"><Button href={BOOKING_URL}>Book a consult</Button></div>
	</Section>
{/if}
