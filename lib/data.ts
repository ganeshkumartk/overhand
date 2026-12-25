import 'server-only';
import { cache } from 'react';
import { firstPicture } from '@/components/photo';
import { getCatalogue } from './store';
import { lowest, smallest } from './price';
import type { Category, Product } from './store/types';

/** Everything the public pages may show. */
export const shop = cache(async () => {
  const c = await getCatalogue(), categories = c.categories.filter(x => x.active).sort((a, b) => a.order - b.order), open = new Set(categories.map(x => x.slug));
  const products = c.products.filter(p => p.active && p.prices.length && open.has(p.category)), by = new Map(products.map(p => [p.slug, p])), boxes = c.boxes.filter(b => b.active && b.items.every(i => by.has(i)));
  const originals = products.filter(p => p.range === 'original'), everyday = products.filter(p => p.range === 'everyday');
  return { settings: c.settings, categories, products, originals, everyday, boxes, product: (s: string) => by.get(s), box: (s: string) => boxes.find(b => b.slug === s) };
});
export type Shop = Awaited<ReturnType<typeof shop>>;

export interface Drawer extends Category { count: number; from: number; min: number }
/** Categories with how many things they hold and the lowest price inside. */
export const drawers = cache(async (): Promise<Drawer[]> => {
  const s = await shop();
  return s.categories.map(c => { const l = s.products.filter(p => p.category === c.slug); return { ...c, count: l.length, from: l.length ? Math.min(...l.map(p => lowest(p.prices))) : 0, min: l.length ? Math.min(...l.map(p => smallest(p.prices))) : 0 }; });
});
/** the short form sent to the browser for lists and search */
export const brief = (p: Product) => ({ slug: p.slug, name: p.name, category: p.category, range: p.range, blurb: p.blurb, prices: p.prices, days: p.days, image: firstPicture(...p.images), tags: p.tags, shelf: p.shelf, craft: p.craft, life: p.life, fit: p.fit, images: p.images, model: p.model, colours: p.colours, marks: p.marks });
export type Card = ReturnType<typeof brief>;
