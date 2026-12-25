import type { Product, Who } from './store/types.ts';
import { quote, type Terms } from './price.ts';

/** what the picker needs to know about a piece */
export type Piece = Pick<Product, 'slug' | 'name' | 'blurb' | 'prices' | 'shelf' | 'craft' | 'fit' | 'life' | 'images'>;
export type Avoid = 'food' | 'leather' | 'faith' | 'scent';
const AVOID: Record<Avoid, (g: Piece) => boolean> = {
  food: g => g.shelf === 'finish' && !['candle', 'incense', 'sandal-soap'].includes(g.slug),
  leather: g => g.craft === 'leather' || g.craft === 'silk',
  faith: g => ['brass-lamp', 'incense'].includes(g.slug),
  scent: g => ['incense', 'candle', 'sandal-soap'].includes(g.slug),
};
export interface Trio<T extends Piece = Piece> { items: [T, T, T]; per: number }

/** Boxes that suit the person, the money and the number. Best first, and different from each other. */
export function pick<T extends Piece>(s: Terms, gifts: T[], who: Who, budget: number, q: number, n = 3, avoid: Avoid[] = []): Trio<T>[] {
  const ok = gifts.filter(g => g.fit?.[who] && !avoid.some(a => AVOID[a](g))), on = (x: string) => ok.filter(g => g.shelf === x);
  const all: (Trio<T> & { s: number })[] = [], first = (g: Piece) => g.prices[0][1];
  for (const f of on('finish')) for (const u of on('use')) for (const k of on('keep')) {
    const { per } = quote(s, [f.prices, u.prices, k.prices], q);
    if (per > budget) continue;
    let m = f.fit![who]! + u.fit![who]! * 1.3 + k.fit![who]! * 1.5 + (per / budget) * 7;
    if (f.craft === u.craft || f.craft === k.craft) m -= 2.5;
    if (u.craft === k.craft) m -= 3;
    if (first(k) < first(u) * 0.7) m -= 1.5;
    all.push({ items: [f, u, k], per, s: m });
  }
  all.sort((a, b) => b.s - a.s);
  const out: Trio<T>[] = [];
  for (const c of all) {
    if (out.every(o => o.items.filter((p, i) => p.slug === c.items[i].slug).length <= 1)) out.push({ items: c.items, per: c.per });
    if (out.length === n) break;
  }
  return out;
}
/** The least a sensible box costs for this person, for when the budget is too small. */
export function floor(s: Terms, gifts: Piece[], who: Who, q: number, avoid: Avoid[] = []): number | undefined {
  const min = (x: string) => gifts.filter(g => g.shelf === x && g.fit?.[who] && !avoid.some(a => AVOID[a](g))).sort((a, b) => a.prices[0][1] - b.prices[0][1])[0]?.prices;
  const f = min('finish'), u = min('use'), k = min('keep');
  return f && u && k ? quote(s, [f, u, k], q).per : undefined;
}
