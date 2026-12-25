import { brief, type Card, type Shop } from './data';
import type { GiftBox } from './store/types';
/** Small helpers that turn store records into what the cards need. */
export const cards = (s: Shop, slugs: string[]): Card[] => slugs.map(x => s.product(x)).filter(p => p !== undefined).map(brief);
export const boxView = (s: Shop, b: GiftBox) => ({ slug: b.slug, name: b.name, line: b.line, pieces: b.items.map(i => s.product(i)!.prices) });
/** One everyday thing from each of these categories, about the middle of its price range. */
export const fromDrawers = (s: Shop, slugs: string[], n = 4): Card[] => slugs.flatMap(c => { const l = s.everyday.filter(p => p.category === c).sort((a, b) => a.prices[0][1] - b.prices[0][1]); return l.length ? [l[Math.floor((l.length - 1) / 2)]] : []; }).slice(0, n).map(brief);
