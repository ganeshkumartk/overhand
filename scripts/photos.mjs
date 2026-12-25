// Turns the originals in photos/ into WebP at five widths, and writes lib/photos.json (size, words, credit, average colour).
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import sharp from 'sharp';
const WIDTHS = [240, 480, 960, 1600], src = 'photos', out = 'public/img'; mkdirSync(out, { recursive: true });
const credits = Object.fromEntries(JSON.parse(readFileSync(`${src}/credits.json`)).map(c => [c.file.replace(/\.\w+$/, ''), c]));
const words = JSON.parse(readFileSync(`${src}/words.json`)), all = {};
for (const f of readdirSync(src).filter(f => /\.(jpe?g|png)$/.test(f)).sort()) {
  const key = f.replace(/\.\w+$/, ''), from = `${src}/${f}`, m = await sharp(from).metadata();
  for (const w of WIDTHS) { const to = `${out}/${key}-${w}.webp`; if (!existsSync(to) || statSync(to).mtimeMs < statSync(from).mtimeMs) await sharp(from).resize({ width: Math.min(w, m.width) }).webp({ quality: w > 1000 ? 80 : 78, effort: 5 }).toFile(to); }
  const { dominant: d } = await sharp(from).stats(), c = credits[key], hex = '#' + [d.r, d.g, d.b].map(x => x.toString(16).padStart(2, '0')).join('');
  all[key] = { w: m.width, h: m.height, alt: words[key] ?? c?.alt ?? '', tone: hex, ...(c && { by: c.photographer, link: c.source_url, licence: c.licence }) };
}
writeFileSync('lib/photos.json', JSON.stringify(all, null, 1)); console.log(Object.keys(all).length, 'pictures');
