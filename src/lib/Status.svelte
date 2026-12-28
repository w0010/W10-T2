<!-- Status.svelte: the info card (LOC, STUDIO, IG, MAIL, CONSULTS). Desktop: top of the tape. Phones/tablets: top of
     the menu. CONSULTS reads like the other rows (its status, OPEN or CLOSED) and, while open, carries the booking
     button at its end, in the same words as every other booking button. -->
<script lang="ts">
	import Button from './Button.svelte';
	import { STUDIO, GUEST, INSTAGRAM, EMAIL_PARTS, CONSULTS_OPEN, BOOKING_URL } from '$lib/contact';

	let email = $state('');
</script>

<dl class="status">
	<dt>LOC</dt><dd>{STUDIO.city}</dd>
	<dt>STUDIO</dt><dd>{STUDIO.name.replace(/ studio$/i, '')}</dd>
	{#if GUEST}<dt>GUEST</dt><dd><a class="guest" href="/#travel">{GUEST.city} · {GUEST.dates}</a></dd>{/if}
	<dt>IG</dt><dd><a href="https://instagram.com/{INSTAGRAM}" target="_blank" rel="noopener">@{INSTAGRAM}</a></dd>
	{#if EMAIL_PARTS[0]}
		<dt>MAIL</dt>
		<dd>
			{#if email}<a href="mailto:{email}">{email}</a>
			{:else}<button onclick={() => (email = EMAIL_PARTS.join('@'))}>[ SHOW ]</button>{/if}
		</dd>
	{/if}
	<dt>CONSULTS</dt>
	<dd>{#if CONSULTS_OPEN}<span>OPEN</span><Button href={BOOKING_URL}>Book</Button>{:else}<span class="dim">CLOSED</span>{/if}</dd>
</dl>

<style>
	.status {
		margin: 0;
		padding: calc(var(--row) / 4) var(--u);
		display: grid;
		grid-template-columns: calc(9 * var(--u)) 1fr;
		text-transform: uppercase;
	}
	dt { color: var(--dim); }
	dd { margin: 0; display: flex; justify-content: space-between; }
	dd a { text-decoration: none; text-transform: none; }
	dd a.guest { text-transform: uppercase; color: var(--accent); } /* news, so it is lit */
	dd :global(.btn) { margin-left: auto; --btn-h: var(--row); padding: 0 calc(2 * var(--u)) 0 var(--u); } /* in a line of the readout: 1 row */
	button { all: unset; cursor: pointer; color: var(--accent); }
	/* in the menu (touch): rows 2 rows apart, so each link's 2-row touch target (app.css --tap) clears its neighbours */
	@media (max-width: 1199px) {
		dt, dd { padding-block: calc(var(--row) / 2); }
		dd a, button { position: relative; }
		dd a::after, button::after { content: ''; position: absolute; inset: var(--tap) 0; }
	}
</style>
