// routes/portfolio/+page.server.ts: the portfolio in two parts (see lib/server/pieces.ts for how photos are filed).
//   featured: the flagship set, the folder static/images/featured, in filename-number order.
//   genres:   everything else, grouped by genre in GENRES order. Each genre is a `preview` (its first PREVIEW
//             pieces, one photo per tattoo) and the `rest`, behind "Show all".
import { GENRES, featured, isLead, pieces } from '$lib/server/pieces';
import type { PageServerLoad } from './$types';

export const prerender = true;
const PREVIEW = 6; // one row of the widest grid

export const load = (async () => {
	const [top, all] = await Promise.all([featured(), pieces()]);
	const genres = GENRES.map(([slug, title]) => {
		const images = all.filter((p) => p.genre === slug);
		const preview = images.filter(isLead).slice(0, PREVIEW);
		return { slug, title, count: images.length, preview, rest: images.filter((p) => !preview.includes(p)) };
	}).filter((g) => g.count);
	return { featured: top, genres, total: top.length + all.length };
}) satisfies PageServerLoad;
