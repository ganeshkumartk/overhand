// Fills the empty drawer picture with a product photograph, for categories that have no rendered drawer of their own.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
const art = JSON.parse(readFileSync('lib/cabinet.json')), cats = JSON.parse(readFileSync('data/seed/categories.json'));
const products = ['c', 'd', 'e'].flatMap(k => JSON.parse(readFileSync(`data/seed/products-${k}.json`)));
const empty = 'public/cabinet/open-empty.webp', { width: W, height: H } = await sharp(empty).metadata();
// where the floor of the drawer is in the empty picture, as parts of its size
const box = { left: Math.round(W * 0.123), top: Math.round(H * 0.094), width: Math.round(W * 0.722), height: Math.round(H * 0.374) };
const best = { stationery: 'colour-pencil-set', sweets: 'motichoor-ladoo-box', hampers: 'diwali-three-box-stack', decor: 'painted-diya-set', glassware: 'cutting-chai-glasses', games: 'full-size-carrom-board', kids: 'colour-building-blocks', wallets: 'tan-bifold-wallet', kitchen: 'steel-masala-dabba', textiles: 'embroidered-cushion-cover', frames: 'botanical-print-trio', smart: 'square-smartwatch', socks: 'ribbed-cotton-socks', fitness: 'hex-dumbbell-pair', wellness: 'herbal-soap-bars', eco: 'bamboo-cutlery-roll', gadgets: 'folding-lantern-lamp', lanyards: 'conference-badge-lanyard-kit' };
for (const c of cats) {
  if (art.open[c.slug] && !best[c.slug]) continue;
  const p = products.find(x => x.slug === best[c.slug]) ?? products.find(x => x.category === c.slug); if (!p) continue;
  const from = `photos/${p.images[0]}.jpg`; if (!existsSync(from)) continue;
  const shade = Buffer.from(`<svg width="${box.width}" height="${box.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".22" stop-color="#000" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const inside = await sharp(from).resize(box.width, box.height, { fit: 'cover', position: sharp.strategy.attention }).composite([{ input: shade }]).toBuffer();
  await sharp(empty).composite([{ input: inside, left: box.left, top: box.top }]).webp({ quality: 82 }).toFile(`public/cabinet/open-${c.slug}.webp`);
  art.open[c.slug] = art.open.empty;
}
writeFileSync('lib/cabinet.json', JSON.stringify(art, null, 1));
