<!-- Section.svelte: a page section and its text box. The section number comes from document order.

  TEXT BOX RULES (every size in u / rows)
  · Brackets: none at rest. The reticle (Reticle.svelte) slides onto the box on hover, like on images: 1 row (= 2.5u) arms, square, 1px, on the box edge.
  · Padding inside: 2 rows top/bottom, 4u left/right (desktop): the glass's rim bends the outer row (Glass.svelte),
    so this leaves one clear row of pane between the rim and the text. Children stack with one blank row between them.
  · Tag label: in the half-row just above the box (¼ row gap): TGT  NN NAME. The tape's trace lands on its right end.
  · Info line: in the half-row just below the box (¼ row gap). Optional (a tagline, a readout).
  · Width hugs the content, max 60u (unless one word is wider: then it fits that word). Text never runs under the tape; images and media may (use `after`).
  · The reticle uses the same corner, label and info positions, so locking on a box lands exactly on it.

  BACKDROP (optional): media behind the text box, full content width (gutter to gutter, under the tape). See styles.

  <Section tag="Index" info="CYBERPUNK :: PROCEDURAL">…text box…{#snippet after()}…full-width media…{/snippet}</Section> -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		tag,
		info = '',
		id,
		children,
		after,
		backdrop,
		figure,
		stage,
		bleed = false,
		room = '',
		compact = false,
		minor = false,
		spread = false,
		wide = false
	}: {
		tag: string;
		info?: string;
		id?: string;
		children: Snippet;
		after?: Snippet;
		backdrop?: Snippet;
		figure?: Snippet; // a display beside the text box (Figure.svelte); stacks below it on narrow screens
		stage?: Snippet; // a layer filling the whole section behind the content (e.g. the Contact skull)
		bleed?: boolean; // the stage runs edge to edge of the screen instead of gutter to gutter
		room?: string; // extra empty space above the content (a CSS length): breathing room for the stage, text stays put
		compact?: boolean; // content height instead of a full screen (e.g. portfolio years); the last section still fills
		wide?: boolean; // the text box runs the full width of the field, from the content edge to just short of the tape (see SPREAD)
		spread?: boolean; // a wide text box centred on the screen's axis instead of the left content edge (see SPREAD)
		minor?: boolean; // keeps its tag but earns no label in the desktop tape's index (e.g. portfolio years)
	} = $props();
</script>

<section data-tag={tag} data-minor={minor ? '' : undefined} {id} style={room ? `--room: ${room}` : undefined} class:has-backdrop={!!backdrop} class:has-figure={!!figure} class:has-stage={!!stage} class:compact class:spread class:wide>
	{#if stage}<div class="stage" class:bleed>{@render stage()}</div>{/if}
	{#if backdrop}<div class="backdrop">{@render backdrop()}</div>{/if}
	<div class="block" data-tgt>
		{@render children()}
		<p class="deco tag"><span class="tgt">TGT{'  '}</span><span class="num"></span>{tag}</p>
		{#if info}<p class="deco info">{info}</p>{/if}
	</div>
	{#if figure}<div class="figure">{@render figure()}</div>{/if}
	{@render after?.()}
</section>

<style>
	/* TOP RULE: the tag sits on --dock (the tape's first label row) when the section's top is at the screen top,
	   so scrolling to any section lands its tag on the tape with zero trace. Tag centre = block top − --tag-gap.
	   HEIGHT: every section fills the screen; the last fills it between header and footer. */
	section {
		--tag-gap: calc(var(--row) / 2); /* block top → the tag's centre line */
		min-height: 100vh;
		padding: calc(var(--room, 0px) + var(--dock) + var(--tag-gap)) 0 calc(2 * var(--row)); /* sides come from the frame's --gutter */
		/* THE GRID, drawn: faint lines every 1u and every row, behind the section's content (app.css --grid-line;
		   transparent turns it off). Each section draws its own, starting at its own text box's top-left corner
		   (--grid-y = this section's top padding), so text always sits in the cells. One grid for the whole page
		   couldn't: the first text box starts ¾ row + 1px down the page (the header band's ¼-row geometry and the
		   status box's 1px border), and any photo wall shifts everything after it by its own odd height.
		   Where two sections meet, their grids may be out of step by part of a row. */
		--grid-y: calc(var(--room, 0px) + var(--dock) + var(--tag-gap));
		background:
			linear-gradient(to right, var(--grid-line) 1px, transparent 1px) 0 var(--grid-y) / var(--u) var(--row),
			linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px) 0 var(--grid-y) / var(--u) var(--row);
	}
	/* compact sections stack instead of filling a screen each. Between one's content and the next one's text box:
	   2 rows (its bottom padding) + this top padding. Desktop takes 7 rows, so the tape's trace, which runs along the
	   tag row just above the box, has clear air on both sides; compact screens have no trace and keep 4. */
	.compact { min-height: 0; padding-top: calc(7 * var(--row)); --grid-y: 0px; } /* whole rows of padding: the grid starts at the section's top */
	.compact:first-of-type { padding-top: calc(var(--dock) + var(--tag-gap)); --grid-y: calc(var(--dock) + var(--tag-gap)); }
	section:last-of-type { min-height: calc(100vh - var(--head) + var(--room, 0px)); } /* room sits above, so the last screen is unchanged */
	/* phones and tablets: no tape to dock to, so a full screen per section is just dead space. Only the first (the
	   opening screen) and the last (Contact's skull frame) keep their height; the rest hug their content. */
	@media (max-width: 1199px) {
		/* The scroll box's label stands in for the tag here, and it is a full-row chip, not half-row text: at the
		   desktop gap it sat flush on the text. 1¼ rows puts ¾ row of air between the chip and the text, and keeps
		   a page's opening text clear of the top falloff's blur. */
		section { --tag-gap: calc(1.25 * var(--row)); }
		.compact { padding-top: calc(4 * var(--row)); }
		section:not(:first-of-type, :last-of-type) { min-height: 0; }
	}

	/* Backdrop: the media and the text box share one grid cell. The media keeps its own proportions (from the
	   img's width/height) up to ⅔ of the screen's height, and only grows past that if the box needs more room; it starts 2 rows above the box and ends
	   2 rows below it at minimum. The box insets 4u (= --edge) from the media's left edge. */
	.has-backdrop { display: grid; isolation: isolate; align-content: start; }
	.has-backdrop > .backdrop,
	.has-backdrop > .block { grid-area: 1 / 1; }
	.backdrop { position: relative; z-index: -1; margin-top: calc(-2 * var(--row)); overflow: hidden; }
	/* Height: the media's own proportions, but never more than ⅔ of the screen (an ultrawide window would make it
	   taller than the screen), cropped to fit. min-height wins over max-height, so it still grows with the box. */
	.backdrop > :global(img),
	.backdrop > :global(video) { display: block; width: 100%; height: auto; max-height: 66vh; min-height: 100%; object-fit: cover; }
	.has-backdrop .block { align-self: start; margin: 0 0 calc(2 * var(--row)) var(--edge); }

	/* Figure: text box left (its own width), display right, 8u apart (= --gutter); the display is 25 rows tall
	   and runs to the content edge, under the tape. Narrow screens: display below the box, 12 rows. */
	.has-figure { display: grid; grid-template-columns: calc(60 * var(--u)) 1fr; column-gap: var(--gutter); align-items: start; }
	.has-figure > .block { width: 100%; } /* every display starts on the same line */
	.has-figure > :global(:not(.block, .figure)) { grid-column: 1 / -1; }
	/* top flush with the text box, so the tag row (and its trace) runs just above the display, never through it */
	/* --figure-h: a page may set it (on an ancestor) to size the display itself, e.g. auto for a video's own shape */
	.figure { height: var(--figure-h, calc(25 * var(--row))); }
	@media (max-width: 1199px) {
		.has-figure { grid-template-columns: 1fr; }
		.figure { height: var(--figure-h, calc(12 * var(--row))); margin-top: calc(3 * var(--row)); }
	}

	/* Stage: fills the section (gutter to gutter, under the tape) behind everything else in it */
	.has-stage { position: relative; isolation: isolate; }
	.stage { position: absolute; inset: 0; z-index: -1; }
	/* the last section's stage runs on under the (transparent) footer to the page bottom */
	section:last-of-type > .stage { bottom: calc(-1 * var(--head)); }
	/* a full-bleed stage: edge to edge of the screen, out past the frame's gutters and side rules */
	.stage.bleed { left: calc(-1 * var(--inset-l)); right: calc(-1 * var(--inset-r)); }

	.block {
		position: relative;
		width: fit-content;
		max-width: calc(60 * var(--u));
		min-width: min-content; /* wins over max-width: a long heading word widens the box instead of overflowing */
		padding: calc(2 * var(--row)) calc(4 * var(--u));
	}
	/* phones and tablets: no pointer to lock the reticle on, so the box drops the padding it keeps for the
	   brackets; text runs to the content edges, tag and info stay just above and below it */
	@media (max-width: 1199px) {
		.block { padding: 0; }
	}
	/* GLASS (desktop): the box is a pane of glass, edge to edge of the box (where the reticle's brackets land; they
	   sit on top). Two layers behind the text: ::before frosts the page behind (blur, a dark tint for contrast);
	   ::after bends that at the rim (Glass.svelte's #refract; Chromium only, others keep the frost).
	   Phones: no padding, so no pane. */
	@media (min-width: 1200px) {
		.block { isolation: isolate; }
		.block::before,
		.block::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; }
		.block::before {
			/* a light pane: enough blur and tint to keep text readable over a photo or the skull, no more. The grid
			   is drawn again on the pane (over the blur, under the text), so the box reads as glass laid on the
			   grid, not a dark slab over it. Same cells: the box's corner is on the section's grid. */
			background:
				linear-gradient(to right, var(--grid-line) 1px, transparent 1px) 0 0 / var(--u) var(--row),
				linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px) 0 0 / var(--u) var(--row),
				rgb(11 13 13 / 0.2);
			-webkit-backdrop-filter: blur(4px) saturate(1.2) brightness(0.85);
			backdrop-filter: blur(4px) saturate(1.2) brightness(0.85);
		}
		.block::after { backdrop-filter: url(#refract); }
	}
	/* SPREAD (desktop): one wide box centred on the screen's axis, the line the header nav and the Contact skull sit
	   on, for a section that should read as a centrepiece (About's biography). Everything else stays on the left
	   content edge. The tape owns the right side, so:
	     lane    = screen edge → 2u inside the tape's left edge
	     between = the screen minus a lane on each side: the symmetric space under the header band's centre
	     field   = left content edge → the right lane: all the room there is
	   Width: `between`, at least 100u (two readable columns) where the field has that much, at most 156u.
	   Position: centred on the axis; where that would run under the tape it slides left, at most to the content
	   edge. So on a wide screen it is truly centred, and on the 150u canvas it fills the field. One formula, no
	   breakpoint. --screen is the section's width plus the frame's insets (100vw would count the scrollbar). */
	@media (min-width: 1200px) {
		.spread, .wide {
			--screen: calc(100% + var(--inset-l) + var(--inset-r));
			--lane: calc(var(--edge) + var(--wing) + 2 * var(--u));
			--between: calc(var(--screen) - 2 * var(--lane));
			--field: calc(var(--screen) - var(--inset-l) - var(--lane));
			--spread: min(calc(156 * var(--u)), max(var(--between), min(var(--field), calc(100 * var(--u)))));
		}
		/* WIDE: the box takes the whole field (whole columns), left-aligned: for a title card that shouldn't be held
		   to the 60u reading width. It stops 2u short of the tape, like every lane. */
		.wide > .block { width: var(--field); max-width: none; }
		.spread > .block {
			width: var(--spread);
			max-width: none;
			margin-left: clamp(0px, calc(var(--screen) / 2 - var(--spread) / 2 - var(--inset-l)), calc(var(--field) - var(--spread)));
		}
		/* snapped to whole columns, so a centred box still sits on the grid (off the true centre by under ½u).
		   round() is Firefox 118+ / Chrome 125+: older browsers get the same boxes, unsnapped. */
		@supports (width: round(1px, 1px)) {
			.spread, .wide { --spread: round(down, min(calc(156 * var(--u)), max(var(--between), min(var(--field), calc(100 * var(--u))))), var(--u)); }
			.wide > .block { width: round(down, var(--field), var(--u)); }
			.spread > .block { margin-left: round(clamp(0px, calc(var(--screen) / 2 - var(--spread) / 2 - var(--inset-l)), calc(var(--field) - var(--spread))), var(--u)); }
		}
	}
	.block > :global(*) { margin: 0; }
	.block > :global(* + *) { margin-top: var(--row); }

	/* decorations: absolutely placed, never part of the stacking rhythm */
	.block > .deco { position: absolute; margin: 0; }

	.tag,
	.info {
		left: 0;
		font-size: 12px;
		line-height: calc(var(--row) / 2);
		white-space: pre-wrap;
		width: max-content;
		max-width: 100%; /* wraps inside the box width on narrow screens */
		text-transform: uppercase;
		color: var(--dim);
		transition: color 0.15s;
	}
	.tag { bottom: calc(100% + var(--tag-gap) - var(--row) / 4); } /* half a row tall, centred on the gap line */
	.info { top: calc(100% + var(--row) / 4); }
	.num::before { content: counter(section, decimal-leading-zero) ' '; }
	/* a page's first section carries no tag (and no label in the tape): the header and the page's own title already
	   say where you are */
	section:first-of-type .tag { display: none; }
	/* phones/tablets: the tag is the section's heading chip, a full row tall, the same chip as the scroll box's
	   docked label (Tape.svelte), and it scrolls with the page like any content. When it reaches the row under the
	   header the docked label takes over in the same spot and this one hides (data-docked, set by Tape.svelte). */
	@media (max-width: 1199px) {
		.tag {
			bottom: calc(100% + var(--tag-gap) - var(--row) / 2); /* a row tall, centred on the same line */
			padding: 0 calc(2 * var(--u)) 0 var(--u);
			font-size: inherit;
			line-height: var(--row);
			white-space: pre;
			background: var(--glass);
			-webkit-backdrop-filter: blur(8px);
			backdrop-filter: blur(8px);
			clip-path: var(--cut);
		}
		.tag .tgt, .tag .num { display: none; }
		section:global([data-docked]) .tag { visibility: hidden; } /* :global: the attribute is set by script */
	}

	/* locked by the reticle (Reticle.svelte toggles .locked) */
	:global(.block.locked) .tag { color: var(--accent); }
</style>
