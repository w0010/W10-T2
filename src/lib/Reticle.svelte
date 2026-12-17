<!-- Reticle.svelte: corner brackets that lock onto any [data-tgt] block under the pointer (or keyboard focus).
     data-tgt="Name"        label: TGT NAME
     data-tgt (empty)       label: the enclosing section's number + tag, e.g. TGT 00 INDEX
     data-tgt-info="..."    readout under the block
     Decorative only; mouse/keyboard, never touch. The native cursor stays. -->
<script lang="ts">
	import { onMount } from 'svelte';

	let on = $state(false);
	let box = $state({ x: 0, y: 0, w: 0, h: 0 });
	let label = $state('');
	let info = $state('');
	let own = $state(false);
	let el: HTMLElement | null = null;

	function sectionTag(t: Element) {
		const s = t.closest('section[data-tag]');
		if (!s) return '';
		const i = [...document.querySelectorAll('section[data-tag]')].indexOf(s);
		return `${String(i).padStart(2, '0')} ${s.getAttribute('data-tag')}`;
	}

	function aim(t: HTMLElement | null) {
		if (el !== t) el?.classList.remove('locked');
		el = t;
		on = !!t;
		if (!t) return; // keep the last box so the fade-out happens in place
		const r = t.getBoundingClientRect();
		box = { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
		// a text box (Section.svelte) carries its own tag and info rows: lock it instead of printing over them
		own = t.classList.contains('block');
		if (own) t.classList.add('locked');
		label = own ? '' : t.dataset.tgt || sectionTag(t);
		info = own ? '' : (t.dataset.tgtInfo ?? '');
	}

	onMount(() => {
		const track = (e: Event) => {
			const t = (e.target as Element).closest?.<HTMLElement>('[data-tgt]') ?? null;
			if (t !== el) aim(t);
		};
		const leave = () => aim(null);
		const ro = new ResizeObserver(() => el && aim(el)); // layout shifts (images loading)
		document.addEventListener('pointerover', track);
		document.addEventListener('focusin', track);
		document.documentElement.addEventListener('pointerleave', leave);
		ro.observe(document.body);
		return () => {
			document.removeEventListener('pointerover', track);
			document.removeEventListener('focusin', track);
			document.documentElement.removeEventListener('pointerleave', leave);
			ro.disconnect();
		};
	});
</script>

<div class="reticle" class:on aria-hidden="true"
	style="transform: translate({box.x}px, {box.y}px); width: {box.w}px; height: {box.h}px">
	<i></i><i></i><i></i><i></i>
	{#if !own}<span class="label">TGT  {label}</span>{/if}
	{#if info}<span class="info">{info}</span>{/if}
</div>

<style>
	.reticle {
		position: absolute;
		top: 0;
		left: 0;
		pointer-events: none;
		z-index: 90;
		opacity: 0;
		transition: transform 0.15s ease-out, width 0.15s ease-out, height 0.15s ease-out, opacity 0.15s;
	}
	.on { opacity: 1; }

	/* Same geometry as a text box (Section.svelte): corners on the edge, 1-row (= 2.5u) square arms; label and info
	   in the half-rows ¼ row above and below. Locking onto a text box lands exactly on its brackets. */
	i { position: absolute; width: var(--row); height: var(--row); border: 0 solid var(--accent); }
	i:nth-child(1) { top: 0; left: 0; border-width: 1px 0 0 1px; }
	i:nth-child(2) { top: 0; right: 0; border-width: 1px 1px 0 0; }
	i:nth-child(3) { bottom: 0; left: 0; border-width: 0 0 1px 1px; }
	i:nth-child(4) { bottom: 0; right: 0; border-width: 0 1px 1px 0; }

	.label, .info {
		position: absolute;
		left: 0;
		font-size: 12px;
		line-height: calc(var(--row) / 2);
		white-space: pre;
		text-transform: uppercase;
		color: var(--accent);
	}
	.label { bottom: calc(100% + var(--row) / 4); }
	.info { top: calc(100% + var(--row) / 4); color: var(--dim); }

	@media (hover: none), (pointer: coarse) {
		.reticle { display: none; }
	}
</style>
