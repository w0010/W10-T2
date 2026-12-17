// lib/server/pieces.ts: the portfolio's photos, read from static/images at build time (both pages are prerendered).
//
// GENRE = FOLDER. A photo's genre is the folder it sits in: static/images/<slug>/. To re-file a photo, move it.
// To reorder, rename or add a genre, edit GENRES (and name the folder to match the slug).
// FEATURED = ITS OWN FOLDER: static/images/featured/ is the flagship set at the top of the portfolio. Its order is
// the number at the front of each filename ("01 Raiden.jpg", "02 ..."). To feature a piece, drag it in and put a
// number in front; to retire it, drag it back to its genre folder (a featured piece is not shown in a genre).
// Files directly in static/images (hero, portrait) are not portfolio pieces.
// FILENAME = DATE + NAME: "YYYYMMDD[-anything] Piece Name.jpg". Both parts are optional.
//   Date: the YYYYMMDD prefix → else EXIF DateTimeOriginal → else undated.
//   Name: the text after the first space (shown as the photo's label). No name: the label is the date.
//   No date prefix at all: the whole filename is the name ("Kraken.jpg").
// Each photo carries its pixel size so the brick layout reserves the right height before images load.
// The pages load small copies, not the originals: `thumb` (the wall) and `large` (the opened photo), made by
// scripts/thumbs.mjs before dev and build. A photo added while the dev server runs has no copies yet, so it shows
// the original until the next start.
import fs from 'node:fs/promises';
import path from 'node:path';

export const GENRES: [slug: string, title: string][] = [
	['cyberpunk', 'Cyberpunk'],
	['optical', 'Optical'],
	['ornamental', 'Ornamental'],
	['biomechanical', 'Biomechanical'],
	['digital-concepts', 'Concepts'], // digital designs; the short name fits one line in the phone's genre table
	['illustrative', 'Illustrative'] // last: earlier work, kept to show range
];

export type Piece = { src: string; thumb: string; large: string; file: string; genre: string; label: string; date: string; w: number; h: number };

// ponytail: minimal JPEG/PNG header + EXIF readers (no dependency). Ceiling: baseline JPEG/PNG only.
function size(buf: Buffer): { w: number; h: number } | null {
	if (buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
	if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
	for (let i = 2; i < buf.length; ) {
		const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
		if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
		i += 2 + len;
	}
	return null;
}

/** EXIF DateTimeOriginal (or DateTime) as "YYYYMMDD", or null. */
function exifDate(buf: Buffer): string | null {
	if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
	for (let i = 2; i < buf.length - 4; ) {
		const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
		if (m === 0xe1 && buf.toString('latin1', i + 4, i + 8) === 'Exif') {
			const t = i + 10, le = buf.toString('latin1', t, t + 2) === 'II';
			const u16 = (o: number) => (le ? buf.readUInt16LE(t + o) : buf.readUInt16BE(t + o));
			const u32 = (o: number) => (le ? buf.readUInt32LE(t + o) : buf.readUInt32BE(t + o));
			const tags = (ifd: number) => {
				const out: Record<number, number> = {};
				for (let k = 0, n = u16(ifd); k < n; k++) out[u16(ifd + 2 + k * 12)] = ifd + 2 + k * 12;
				return out;
			};
			const ascii = (e: number) => buf.toString('latin1', t + u32(e + 8), t + u32(e + 8) + 19);
			const ifd0 = tags(u32(4));
			const sub = ifd0[0x8769] ? tags(u32(ifd0[0x8769] + 8)) : {};
			const raw = sub[0x9003] ? ascii(sub[0x9003]) : ifd0[0x0132] ? ascii(ifd0[0x0132]) : '';
			const d = raw.match(/^(\d{4}):(\d{2}):(\d{2})/);
			return d ? d[1] + d[2] + d[3] : null;
		}
		if (m === 0xda) break; // image data starts; no EXIF
		i += 2 + len;
	}
	return null;
}

/** The photos in one folder of static/images. `numbered`: a leading "NN " is the order, not part of the name. */
async function folder(genre: string, numbered = false): Promise<Piece[]> {
	const dir = path.join('static', 'images', genre);
	const files = (await fs.readdir(dir).catch(() => [])).filter((f) => /\.(jpe?g|png)$/i.test(f));
	const group: Piece[] = [];
	for (const file of files) {
		const buf = await fs.readFile(path.join(dir, file));
		const s = size(buf);
		if (!s) continue;
		const fileBase = file.replace(/\.\w+$/, '');
		const base = numbered ? fileBase.replace(/^\d+\s+/, '') : fileBase;
		const dated = base.match(/^(\d{8})\S*\s*(.*)$/); // "20190625-14-02-04 Argyle" → date, name
		const date = dated?.[1] ?? exifDate(buf) ?? '';
		// an undated camera file ("IMG_1234", dated by its EXIF) has no name; in the featured folder what follows the
		// number is always the name
		const name = dated ? dated[2] : date && !numbered ? '' : base.replace(/\s*Brad Wooten Tattoo/, '');
		// no name: the date; neither (an unnamed featured file): its number, as a code
		const label = (name || (date ? `${date.slice(0, 4)}.${date.slice(4, 6)}.${date.slice(6)}` : `T${fileBase.slice(0, 2)}`)).toUpperCase();
		const src = `/images/${genre}/${file}`, copy = `/thumbs/${genre}/${fileBase}`;
		const has = await fs.access(path.join('static', copy + '.l.webp')).then(() => true, () => false);
		group.push({ src, thumb: has ? copy + '.webp' : src, large: has ? copy + '.l.webp' : src, file, genre, label, date, ...s });
	}
	return group;
}

/** The flagship set, in filename (number) order. */
export const featured = async () => (await folder('featured', true)).sort((a, b) => a.file.localeCompare(b.file));

/** Every other piece, in GENRES order; within a genre newest first, then undated by name. */
export async function pieces(): Promise<Piece[]> {
	const out: Piece[] = [];
	for (const [genre] of GENRES) {
		const group = await folder(genre);
		group.sort((a, b) => (b.date || '0').localeCompare(a.date || '0') || a.file.localeCompare(b.file));
		out.push(...group);
	}
	return out;
}

/** One photo per tattoo: a second or third angle of the same Instagram post is named "-igNN-1", "-igNN-2". */
export const isLead = (p: Piece) => !/-ig\d+-[1-9]/.test(p.file);
