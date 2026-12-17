// routes/+page.server.ts: the home wall, "Recent work": the newest dated tattoos in the portfolio, one photo per
// tattoo, newest first. Digital concepts are designs, not finished work, so they are left out.
// ponytail: fed by the files, so a new photo dropped in a genre folder shows here. Brad plans to feed this from
// Instagram instead; swap this load for that when it exists.
import { isLead, pieces } from '$lib/server/pieces';
import type { PageServerLoad } from './$types';

export const prerender = true;

export const load = (async () => {
	const recent = (await pieces())
		.filter((p) => p.date && p.genre !== 'digital-concepts' && isLead(p))
		.sort((a, b) => b.date.localeCompare(a.date))
		.slice(0, 12) // the wall shows 6 to 12, by its width
		.map((p) => ({ src: p.thumb, code: p.label }));
	return { recent };
}) satisfies PageServerLoad;
