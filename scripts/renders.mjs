// npm run renders -- ../studio
// Brings finished studio pictures and models into the site: product and box pictures, the cabinet, the hero box with its cut-out layers, and GLB models.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const from = process.argv[2] ?? '../studio', out = `${from}/out`; for (const d of ['public/img', 'public/layers', 'public/models', 'public/cabinet', 'photos']) mkdirSync(d, { recursive: true });
// Above its own tile an open drawer keeps only solid things, such as a tall bottle. Soft shadow there would fall on whatever the page has above the cabinet.
async function opened(f, to) {
  const { data: d, info: { width: w, height: h } } = await sharp(`${out}/cabinet/${f}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), r = JSON.parse(readFileSync(`${out}/cabinet/cabinet.json`)).open[f.slice(5, -5)], top = Math.round((-r.y / r.h) * h);
  for (let i = 3; i < top * w * 4; i += 4) { const x = ((i >> 2) % w) / w * r.w + r.x, edge = x < 0.03 || x > 0.97; if (d[i] < 215 || (edge && d[i - 1] + d[i - 2] + d[i - 3] < 60)) d[i] = 0; }
  await sharp(d, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(to);
}
let n = 0;
for (const f of readdirSync(out).filter(f => /^(obj|box|story)-.*\.png$/.test(f))) { await sharp(`${out}/${f}`).jpeg({ quality: 93, chromaSubsampling: '4:4:4' }).toFile(`photos/${f.replace('.png', '.jpg')}`); n++; }
if (existsSync(`${out}/hero-empty.png`)) for (const w of [960, 1600, 2000]) await sharp(`${out}/hero-empty.png`).resize({ width: w }).webp({ quality: 82, effort: 6 }).toFile(`public/img/hero-empty-${w}.webp`);
const list = `${out}/layers/layers.json`; if (existsSync(list)) { const l = JSON.parse(readFileSync(list)); for (const s of Object.keys(l)) if (existsSync(`${out}/layers/${s}.webp`)) copyFileSync(`${out}/layers/${s}.webp`, `public/layers/${s}.webp`); else delete l[s]; writeFileSync('lib/layers.json', JSON.stringify(l, null, 1)); }
const cab = `${out}/cabinet`; if (existsSync(`${cab}/cabinet.json`)) {
  copyFileSync(`${cab}/cabinet.json`, 'lib/cabinet.json');
  for (const f of readdirSync(cab).filter(f => /^(closed|open)-.*\.(png|webp)$/.test(f))) { const to = `public/cabinet/${f.replace(/\.png$/, '.webp')}`; if (f.startsWith('open')) await opened(f, to); else await sharp(`${cab}/${f}`).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(to); }
}
let m = 0; if (existsSync(`${from}/glb`)) for (const f of readdirSync(`${from}/glb`).filter(f => f.endsWith('.glb'))) { copyFileSync(`${from}/glb/${f}`, `public/models/${f}`); m++; }
console.log(n, 'pictures,', m, 'models. Now run npm run photos');
