<!-- CodecFace.svelte: THE codec portrait: Brad's face as a screen picture from Metal Gear Solid's radio. One
     component, used wherever his face appears (Contact, Portfolio), so the effect is defined once. Layers, bottom up:
       1 the halo: the same picture again, blurred and lifted, filling the whole box. Nothing else lights the rim:
         it is the picture's own light spread sideways, the way a CRT's glass carries an image's glow past its
         edge. So the rim is bright where the picture is bright and dark where it is dark. (An even band of light
         all round was tried and read as a drawn frame: too strong.)
       2 the picture, through the site's dither coloured on the accent's ramp (#codec), set in from the box's edge and
         FADING OUT toward it. So the border is not a drawn line: it is the band where the picture has faded and
         only its halo is left, brighter where the picture is bright.
       3 static: a tile of noise that jumps to a new position several times a second, as texture over the picture;
       4 the sweep: one soft bright band that travels down the picture every few seconds, like a slow refresh;
       5 scanlines over everything, halo included: fixed dark lines every 3px. It is all one screen.
     A faint glow spills outside the box. Its corners are square (see PROPORTIONS).
     Size: --face-w × --face-h on the element or an ancestor (default 10u × 5 rows). --face-rim: how far the
     picture's fade reaches in from the edge (default: in proportion to the width, see PROPORTIONS below); a tightly cropped photo, with the face right up to
     its edges, needs more. --face-halo: the rim light's strength (default 1); lower it for a photo that is bright
     right at its edge, or the rim becomes a bright bar there. --face-tone: see COLOUR below. focus: which part of the photo
     to keep when it is cropped to that shape (CSS object-position).
     Reduced motion: the static and the sweep stand still (app.css switches animations off). -->
<script lang="ts">
	let { src, alt, focus = '50% 30%' }: { src: string; alt: string; focus?: string } = $props();
</script>

<figure class="face">
	<img class="halo" {src} alt="" aria-hidden="true" loading="lazy" style="object-position: {focus}" />
	<div class="pic">
		<img class="dither" {src} {alt} loading="lazy" style="object-position: {focus}" />
		<i class="static" aria-hidden="true"></i>
		<i class="sweep" aria-hidden="true"></i>
	</div>
</figure>

<style>
	/* PROPORTIONS: the edge is drawn relative to the picture's width, so a smaller portrait is the same picture
	   scaled down, not the same picture with a relatively thicker edge. The base is the Portfolio title's face,
	   16u wide: there the rim is 0.9u, the halo's blur 7px, the outer glow 12px. On a picture LARGER than the base
	   the edge grows with it only up to twice the base's (min): a big picture gets a bigger glow, but a rim that
	   kept growing became a wide soft border.
	   Corners are square, like everything else on the site and like the reticle's brackets that sit on some of
	   these pictures: the fade and the glow soften them enough. */
	.face {
		--w: var(--face-w, calc(10 * var(--u)));
		--rim: var(--face-rim, min(calc(var(--w) * 0.05625), calc(1.8 * var(--u))));
		--blur: min(calc(var(--w) * 0.0456), 14px);
		position: relative; flex: none; width: var(--w); height: var(--face-h, calc(5 * var(--row))); margin: 0;
		overflow: hidden; isolation: isolate;
		box-shadow: 0 0 min(calc(var(--w) * 0.078), 24px) rgb(60 255 215 / 0.2);
	}
	img { width: 100%; height: 100%; object-fit: cover; }
	/* COLOUR: the picture goes through #codec (Dither.svelte): the site's dither, coloured by a tone curve whose
	   white is the accent itself, whose mid-tone is a deep saturated teal and whose black is the page's background.
	   Before it, the photo's tones are stretched (contrast, brightness) so its lightest skin reaches white, i.e.
	   lands on the accent. */
	/* --face-tone: the stretch applied before the colouring. The default suits a studio portrait (light backdrop,
	   lit face): more contrast, a little brighter. It crushes a dark photo's shadows to the floor; give such a photo
	   a gentler one (brighter, LESS contrast, which lifts the blacks). */
	.pic img { filter: var(--face-tone, contrast(1.3) brightness(1.12)) url(#codec); }
	/* 1 the halo: dither first (so it is the same teal picture), then spread and lifted */
	.halo { position: absolute; inset: 0; filter: var(--face-tone, contrast(1.3) brightness(1.12)) url(#codec) blur(var(--blur)) brightness(1.35); transform: scale(1.12); opacity: var(--face-halo, 1); }
	/* 2 the picture: 1 rim in from the edge, feathered across 1½ rims on every side */
	.pic {
		position: absolute;
		inset: calc(var(--rim) / 2);
		overflow: hidden;
		--feather: calc(1.5 * var(--rim));
		-webkit-mask-image: linear-gradient(to right, transparent, #000 var(--feather), #000 calc(100% - var(--feather)), transparent), linear-gradient(to bottom, transparent, #000 var(--feather), #000 calc(100% - var(--feather)), transparent);
		mask-image: linear-gradient(to right, transparent, #000 var(--feather), #000 calc(100% - var(--feather)), transparent), linear-gradient(to bottom, transparent, #000 var(--feather), #000 calc(100% - var(--feather)), transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
	}
	/* 3 static: grey noise, bigger than the picture so it can jump about without showing an edge */
	.static {
		position: absolute;
		inset: -64px;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='n' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		/* overlay, not screen: mid-grey noise leaves the picture's tone alone and only adds texture. Screened, it
		   laid a grey veil over the whole picture and lifted the blacks. */
		mix-blend-mode: overlay;
		opacity: 0.55;
		animation: static 0.5s steps(1) infinite;
	}
	@keyframes static {
		0% { transform: translate(0, 0); }
		17% { transform: translate(-37px, 22px); }
		33% { transform: translate(19px, -48px); }
		50% { transform: translate(-52px, -11px); }
		67% { transform: translate(41px, 35px); }
		83% { transform: translate(-8px, -29px); }
	}
	/* 4 the sweep */
	.sweep { position: absolute; left: 0; right: 0; top: 0; height: 22%; background: linear-gradient(transparent, rgb(143 227 208 / 0.22) 55%, rgb(143 227 208 / 0.05) 60%, transparent); transform: translateY(-110%); animation: sweep 3.6s linear infinite; }
	@keyframes sweep { to { transform: translateY(560%); } }
	/* THE FLOOR: nothing in the box is darker than the site's background colour. A last layer of that colour,
	   blended so it only shows where what is under it is darker (lighten). The picture's shadows, the scanlines'
	   dark lines and the faded corners all bottom out at the page's own dark, so the portrait sits in the page
	   instead of punching black holes in it. */
	.face::before { content: ''; position: absolute; inset: 0; z-index: 2; background: var(--bg); mix-blend-mode: lighten; pointer-events: none; }
	/* 5 scanlines, over the halo too */
	.face::after { content: ''; position: absolute; inset: 0; z-index: 1; background: repeating-linear-gradient(transparent 0 2px, rgb(0 0 0 / 0.35) 2px 3px); pointer-events: none; }
</style>
