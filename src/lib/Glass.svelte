<!-- Glass.svelte: the #refract filter behind every text box (Section.svelte's .block). Mounted once, in the layout.
     A pane of glass: the page behind the box is blurred (plain CSS, in Section.svelte), and this filter bends it
     at the rim, like a lens edge: within RIM px of each side the backdrop is pulled inward by up to scale/2 px.

     How: feDisplacementMap moves each pixel by (map colour − mid-grey) × scale; red = x, green = y.
     The map is an SVG image with no viewBox, so it lays out at the box's own pixel size and the rim stays RIM px
     wide on a box of any size. Red layer: left strip full → mid, right strip mid → none. Green layer the same for
     top and bottom, screened on so the two channels don't overwrite each other in the corners.

     RIM is 24px = 1 row = the reticle's bracket arm, so the bend ends where the brackets end.
     Chromium only: Safari and Firefox don't run SVG filters as backdrop-filter, and keep the plain blurred pane. -->
<script lang="ts">
	const RIM = 24;
	const strip = (id: string, vertical: boolean, from: string, to: string) =>
		`<linearGradient id='${id}'${vertical ? " x2='0' y2='1'" : ''}><stop stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient>`;
	const map =
		`<svg xmlns='http://www.w3.org/2000/svg' width='100%' height='100%'>` +
		strip('l', false, '#f00', '#800000') + strip('r', false, '#800000', '#000') +
		strip('t', true, '#0f0', '#008000') + strip('b', true, '#008000', '#000') +
		`<rect width='100%' height='100%' fill='#800000'/>` +
		`<rect width='${RIM}' height='100%' fill='url(#l)'/>` +
		`<svg x='100%' overflow='visible'><rect x='-${RIM}' width='${RIM}' height='100%' fill='url(#r)'/></svg>` +
		`<g style='mix-blend-mode:screen'>` +
		`<rect width='100%' height='100%' fill='#008000'/>` +
		`<rect width='100%' height='${RIM}' fill='url(#t)'/>` +
		`<svg y='100%' overflow='visible'><rect y='-${RIM}' width='100%' height='${RIM}' fill='url(#b)'/></svg>` +
		`</g></svg>`;
	const href = 'data:image/svg+xml,' + encodeURIComponent(map);
</script>

<svg width="0" height="0" aria-hidden="true">
	<filter id="refract" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
		<feImage {href} preserveAspectRatio="none" result="map" />
		<feDisplacementMap in="SourceGraphic" in2="map" scale="48" xChannelSelector="R" yChannelSelector="G" />
	</filter>
</svg>

<style>
	svg { position: absolute; }
</style>
