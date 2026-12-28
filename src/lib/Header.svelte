<!-- Header.svelte: always fixed, transparent; the falloff (+layout) backs it.
     The band's wings run under the wordmark (left) and the status box (right); its centre runs over the nav.
     Phones/tablets: [ MENU ] opens the pages, the contact lines and the booking button (see THE MENU below), over a veil
     that hides the whole page, scroll box included. Only the bands and side rules stay above it (they're the
     screen's bezel). The site title stays in the header at every size. -->
<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import Band from './Band.svelte';
	import Button from './Button.svelte';
	import { STUDIO, GUEST, INSTAGRAM, EMAIL_PARTS, CONSULTS_OPEN, BOOKING_URL } from '$lib/contact';
	import { menuHeld } from './dissolve';
	import Wordmark from './Wordmark.svelte';

	const NAV = [
		['/portfolio', 'Portfolio'],
		['/about', 'About'],
		['/appointments', 'Appointments']
	];

	let open = $state(false);
	let email = $state(''); // joined on tap, so the address is never in the page's HTML
	const path = $derived(page.url.pathname);
	const current = (href: string) => (path === href || path.startsWith(href + '/') ? 'page' : undefined);
	afterNavigate(() => (open = false));
	// while the menu is open the page behind it doesn't scroll
	$effect(() => {
		document.documentElement.style.overflow = open ? 'hidden' : '';
		menuHeld.set(open); // the page turns to characters behind the menu (Dissolve.svelte)
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<header>
	<div class="band"><Band /></div>

	<div class="mark"><Wordmark current={path === '/'} /></div>

	<nav aria-label="Main">
		<ul class="wide">
			{#each NAV as [href, label]}
				<li><a {href} aria-current={current(href)}>{label}</a></li>
			{/each}
		</ul>
		<details class="narrow" bind:open>
			<summary>{open ? '[ CLOSE ]' : '[ MENU ]'}</summary>
			<!-- svelte-ignore a11y_click_events_have_key_events (Escape closes it) -->
			<div class="veil" role="presentation" onclick={() => (open = false)}></div>
			<!-- THE MENU (compact screens), top to bottom in the order a visitor needs it:
			     1 where to go: the pages, large, one per line (the reason the menu was opened);
			     2 who and where, small, and the two ways to reach Brad directly;
			     3 the one action, full width at the bottom where a thumb rests.
			     It fills the screen between header and footer: pages at the top, the rest at the bottom. -->
			<div class="panel">
				<ul>
					{#each [['/', 'Home'], ...NAV] as [href, label], i}
						<li style="--i: {i}">
							<a {href} aria-current={href === '/' ? (path === '/' ? 'page' : undefined) : current(href)}>
								<span class="n">{String(i).padStart(2, '0')}</span>{label}
							</a>
						</li>
					{/each}
				</ul>
				<div class="foot">
					<p class="where">{STUDIO.city} · {STUDIO.name}</p>
					{#if GUEST}<p class="reach" style="text-transform: uppercase"><a href="/#travel">Guest spot: {GUEST.city} · {GUEST.dates}</a></p>{/if}
					<p class="reach">
						<a href="https://instagram.com/{INSTAGRAM}" target="_blank" rel="noopener">IG @{INSTAGRAM}</a>
						{#if EMAIL_PARTS[0]}
							{#if email}<a href="mailto:{email}">{email}</a>
							{:else}<button onclick={() => (email = EMAIL_PARTS.join('@'))}>[ SHOW EMAIL ]</button>{/if}
						{/if}
					</p>
					{#if CONSULTS_OPEN}<div class="cta"><Button href={BOOKING_URL}>Book a consult</Button></div>
					{:else}<p class="where">CONSULTS CLOSED</p>{/if}
				</div>
			</div>
		</details>
	</nav>
</header>

<style>
	header {
		position: fixed;
		inset: 0 0 auto;
		height: var(--head);
		z-index: 80;
		text-transform: uppercase;
	}
	.band {
		position: absolute;
		left: var(--edge);
		right: var(--edge);
		top: var(--band-top);
		height: var(--bevel);
	}

	.mark,
	nav {
		position: absolute;
		top: calc(var(--row) / 2);
	}
	a { text-decoration: none; }
	.mark { left: calc(var(--edge) + 2 * var(--u)); }
	/* where you are: outlined and cut (a solid fill means a button) */
	nav a[aria-current] { color: var(--accent); outline: 1px solid var(--accent); outline-offset: -1px; clip-path: var(--cut); background: var(--cut-line); }

	nav { left: 50%; transform: translateX(-50%); }
	/* 4u apart: the links fit the band's centre on the 150u desktop canvas (62u; app.css) with room for a fourth */
	.wide { display: flex; gap: calc(4 * var(--u)); }
	.wide a { position: relative; display: inline-block; } /* inline-block: the box is a full row */
	.wide a::after { content: ''; position: absolute; inset: var(--tap) 0; } /* 2-row touch target */
	nav a { color: var(--dim); padding: 0 calc(2 * var(--u)) 0 var(--u); } /* all padded like the current one (cut) */
	nav a:hover { color: var(--text); }

	.narrow { display: none; }
	summary { position: relative; list-style: none; cursor: pointer; color: var(--accent); white-space: pre; }
	summary::after { content: ''; position: absolute; inset: var(--tap) 0; } /* 2-row touch target: the header's full height */
	summary::-webkit-details-marker { display: none; }

	/* the veil: under the header's own content, over everything else but the footer and side rules */
	.veil {
		position: fixed;
		inset: 0;
		z-index: -1;
		/* The page behind is already broken into dim characters (Dissolve.svelte), so the veil only darkens them a
		   little and lays scanlines over them: no blur, the characters stay sharp. */
		background: repeating-linear-gradient(transparent 0 2px, rgb(0 0 0 / 0.4) 2px 3px), rgb(11 13 13 / 0.45);
		animation: flicker 0.12s steps(2) 2;
	}
	/* reduced motion: the page stays as it is behind the menu, so the veil blurs and dims it as before */
	@media (prefers-reduced-motion: reduce) {
		.veil {
			-webkit-backdrop-filter: blur(6px) grayscale(1) sepia(1) hue-rotate(125deg) saturate(1.4) brightness(0.4);
			backdrop-filter: blur(6px) grayscale(1) sepia(1) hue-rotate(125deg) saturate(1.4) brightness(0.4);
		}
	}
	@keyframes flicker { 50% { opacity: 0.6; } }

	.panel {
		position: fixed;
		top: var(--head);
		bottom: calc(var(--head) + env(safe-area-inset-bottom, 0px)); /* down to the fixed footer */
		left: calc(var(--edge) + 1px);
		right: calc(var(--edge) + 1px);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: var(--row);
		overflow-y: auto;
		padding: var(--row) calc(2 * var(--u)) var(--row) var(--u);
	}
	/* 1 the pages: the h3 face (Georgia capitals; the display face is kept for the name on home), 3 rows a line, a rule under each, its number in front */
	.panel li { border-bottom: 1px solid var(--rule); animation: type 0.2s steps(12) both; animation-delay: calc(0.1s + var(--i) * 0.06s); }
	.panel li a {
		display: flex;
		align-items: baseline;
		gap: calc(2 * var(--u));
		padding: 0;
		/* 1½ rows tall, or less on a narrow phone so the longest title (Appointments) keeps clear of the edge */
		font: 400 min(calc(1.5 * var(--row)), 7.5vw) / calc(3 * var(--row)) var(--font-heading);
		text-transform: uppercase;
		letter-spacing: var(--track-heading);
		color: var(--text);
	}
	.panel .n { font: 12px / 1 var(--font); color: var(--dim); }
	/* where you are: accent, and marked (a filled chip would read as a button) */
	.panel li a[aria-current] { color: var(--accent); outline: none; clip-path: none; background: none; }
	.panel li a[aria-current]::after { content: 'HERE'; margin-left: auto; font: 12px / 1 var(--font); }
	/* 2 who, where, and the direct lines */
	.foot { display: grid; gap: calc(var(--row) / 2); }
	.foot p { margin: 0; }
	.where { color: var(--dim); }
	.reach { display: flex; flex-wrap: wrap; gap: 0 calc(3 * var(--u)); text-transform: none; }
	.reach a, .reach button { all: unset; position: relative; cursor: pointer; color: var(--accent); line-height: calc(2 * var(--row)); } /* 2-row touch targets */
	/* 3 the action */
	.cta :global(.btn) { display: block; text-align: center; line-height: calc(2 * var(--row)); } /* the main action: 2 rows tall, drawn that size */
	/* teletype: each line prints left to right */
	@keyframes type { from { clip-path: inset(0 100% 0 0); } }

	@media (max-width: 1199px) {
		.wide { display: none; }
		.narrow { display: block; }
		nav { left: auto; right: calc(var(--edge) + var(--u)); transform: none; }
		.band { left: 0; } /* runs off the left screen edge */
		.mark { left: var(--u); } /* on the content edge; it stays put while section labels change in the row below */
		.panel { left: 0; }
	}
</style>
