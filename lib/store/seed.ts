// The first content, read from data/seed.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Category, GiftBox, Product, Settings } from './types.ts';
import { checkBox, checkCategory, checkProduct, checkSettings, productFits, type Checked } from './validate.ts';

export interface Seed { categories: Category[]; products: Product[]; boxes: GiftBox[]; settings: Settings | null; /** what was left out and why */ skipped: string[] }
export const EMPTY_SETTINGS: Settings = { name: 'Overhand', email: 'hello@overhand.example', phone: '', whatsapp: '', city: '', hours: '', boxPrice: 0, shipHome: 0, shipOffice: 0, setup: 0, setupFree: 0, sampleDays: 0, transitDays: 0 };
const dir = () => process.env.OVERHAND_SEED_DIR || join(/* turbopackIgnore: true */ process.cwd(), 'data', 'seed');

export function readSeed(): Seed {
  const out: Seed = { categories: [], products: [], boxes: [], settings: null, skipped: [] }; let names: string[];
  try { names = readdirSync(dir()).filter(f => /^(categories|originals|boxes|settings|products-[\w-]+)\.json$/.test(f)); } catch { return out; }
  names.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
  const cats: Category[] = [], slugs = new Set<string>();
  for (const f of names) {
    let v: unknown;
    try { v = JSON.parse(readFileSync(join(dir(), f), 'utf8')); } catch (e) { out.skipped.push(`${f}: cannot be read. ${e instanceof Error ? e.message : ''}`); continue; }
    if (f === 'categories.json') for (const x of v as unknown[]) { const c = checkCategory(x); if (c.ok) cats.push(c.value); }
    const each = <T extends { slug: string }>(check: (x: unknown) => Checked<T>, to: T[]) => { for (const x of Array.isArray(v) ? v : []) { const c = check(x); if (c.ok) to.push(c.value); else out.skipped.push(`${f}, ${(x as { slug?: string })?.slug ?? '?'}: ${c.problems.map(p => `${p.field}: ${p.message}`).join(' ')}`); } };
    if (f === 'categories.json') each(checkCategory, out.categories);
    else if (f === 'boxes.json') each(checkBox, out.boxes);
    else if (f === 'settings.json') { const c = checkSettings(v); if (c.ok) out.settings = c.value; else out.skipped.push(`${f}: ${c.problems.map(p => p.message).join(' ')}`); }
    else {
      const list: Product[] = []; each(checkProduct, list);
      for (const p of list) { const bad = productFits(p, cats); if (slugs.has(p.slug)) out.skipped.push(`${f}, ${p.slug}: this slug is already used.`); else if (bad.length) out.skipped.push(`${f}, ${p.slug}: ${bad[0].message}`); else { slugs.add(p.slug); out.products.push(p); } }
    }
  }
  if (out.skipped.length) console.warn(`[store] ${out.skipped.length} seed items were left out:\n  ${out.skipped.slice(0, 20).join('\n  ')}`);
  return out;
}
const rank = (f: string) => ['settings.json', 'categories.json', 'originals.json'].indexOf(f) >>> 0;
