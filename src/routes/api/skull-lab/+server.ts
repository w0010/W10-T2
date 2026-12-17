// Dev only: the Skull lab (the Contact section at the bottom of /system) saves its settings here, into
// static/skull/settings.json, which every page's Contact skull loads. A static file, so saving never hot-reloads
// the page you're editing in. Production has no file system writes: 404.
import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { writeFileSync } from 'node:fs';

export async function POST({ request }) {
	if (!dev) error(404);
	writeFileSync('static/skull/settings.json', JSON.stringify(await request.json(), null, '\t') + '\n');
	return new Response(null, { status: 204 });
}
