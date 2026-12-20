// scripts/thumbs.mjs: makes the small copies of every photo that the pages actually load.
// Runs by itself before `npm run dev` and `npm run build`; only new or changed photos are done again.
//
//   static/images/<genre>/<name>.jpg  →  static/thumbs/<genre>/<name>.webp     640px wide: the wall's bricks and tiles
//                                        static/thumbs/<genre>/<name>.l.webp   1800px: the opened photo
//   static/images/<name>.jpg          →  static/thumbs/<name>.webp             1800px: hero, portraits, page photos
//                                        static/thumbs/<name>.m.webp           1200px: the same, for phone screens (srcset)
//                                        static/thumbs/<name>.s.webp           800px: the same, for 1x desktops (srcset)
//
// The originals in static/images stay as they are: they are the source. static/thumbs is not in git; it is rebuilt.
// ponytail: the originals are still copied to the live site though nothing links to them (69 MB of unused files).
// Move them out of static/ if the host's size limit ever matters.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'static/images', OUT = 'static/thumbs';
const SMALL = 640, LARGE = 1800, QUALITY = 74;

async function make(from, to, px, byWidth) {
	const [a, b] = await Promise.all([fs.stat(from), fs.stat(to).catch(() => null)]);
	if (b && b.mtimeMs >= a.mtimeMs) return 0;
	await fs.mkdir(path.dirname(to), { recursive: true });
	const size = byWidth ? { width: px } : { width: px, height: px, fit: 'inside' };
	await sharp(from).rotate().resize({ ...size, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(to);
	return 1;
}

let made = 0;
const isPhoto = (f) => /\.(jpe?g|png)$/i.test(f);
for (const e of await fs.readdir(SRC, { withFileTypes: true })) {
	if (e.isDirectory()) {
		for (const f of (await fs.readdir(path.join(SRC, e.name))).filter(isPhoto)) {
			const from = path.join(SRC, e.name, f), base = path.join(OUT, e.name, f.replace(/\.\w+$/, ''));
			made += await make(from, base + '.webp', SMALL, true);
			made += await make(from, base + '.l.webp', LARGE, false);
		}
	} else if (isPhoto(e.name)) {
		made += await make(path.join(SRC, e.name), path.join(OUT, e.name.replace(/\.\w+$/, '.webp')), LARGE, false);
		made += await make(path.join(SRC, e.name), path.join(OUT, e.name.replace(/\.\w+$/, '.m.webp')), 1200, false);
		made += await make(path.join(SRC, e.name), path.join(OUT, e.name.replace(/\.\w+$/, '.s.webp')), 800, false);
	}
}
if (made) console.log(`thumbs: ${made} made`);
