// The import and export format: which columns there are, how a file is read, and what would change. Safe to use in the browser.
import type { Catalogue, Category, Product } from './types.ts';
import { coloursCell, listCell, pricesCell, readColours, readList, readPrices, readSpec, readYes, specCell, type Read } from './cells.ts';
import { decode, readCsv, writeCsv } from './csv.ts';
import { isPictureRef } from './pictures.ts';
import { LIMITS, MARKS, SHELVES, slugify } from './rules.ts';
import { checkCategory, checkProduct, productFits } from './validate.ts';

export interface Column { key: string; need: 'always' | 'new' | 'no'; what: string; example: string }
export const PRODUCT_COLUMNS: Column[] = [
  { key: 'slug', need: 'no', what: 'The last part of the web address. It is how a row finds its product. Left empty it is made from the name.', example: 'steel-bottle-750' },
  { key: 'name', need: 'new', what: 'The name people see.', example: 'Steel bottle, 750 ml' },
  { key: 'category', need: 'new', what: 'The category name or its web address name. It has to exist already.', example: 'bottles' },
  { key: 'range', need: 'no', what: 'everyday or original. New products are everyday if this is empty.', example: 'everyday' },
  { key: 'blurb', need: 'no', what: 'One or two short sentences.', example: 'Keeps tea hot for eight hours.' },
  { key: 'body', need: 'no', what: 'The longer text on the product page.', example: 'Double wall steel with a bamboo lid.' },
  { key: 'prices', need: 'new', what: 'Quantity:price for one piece before GST, smallest quantity first. The first quantity is the smallest order. With one price only, end with a bar so that Excel does not turn it into a time.', example: '50:420 | 100:395 | 500:360' },
  { key: 'days', need: 'new', what: 'Working days to make the smallest order.', example: '10' },
  { key: 'images', need: 'no', what: 'Picture keys, upload addresses or https links. The first is the main picture.', example: 'https://example.com/bottle.jpg | copper-bottle' },
  { key: 'model', need: 'no', what: 'Address of a 3D model that is already uploaded.', example: '/uploads/steel-bottle-a1b2c3.glb' },
  { key: 'colours', need: 'no', what: 'Name and hex value of each colour.', example: 'Black #222222 | White #f4f4f0' },
  { key: 'marks', need: 'no', what: `How a logo goes on. Any of: ${MARKS.join(', ')}.`, example: 'laser engraving | uv print' },
  { key: 'spec', need: 'no', what: 'Facts, written as name: value.', example: 'Size: 750 ml | Material: Steel' },
  { key: 'tags', need: 'no', what: 'Words for search.', example: 'travel | gym' },
  { key: 'active', need: 'no', what: 'yes or no. New products are on if this is empty.', example: 'yes' },
  { key: 'shelf', need: 'no', what: 'finish, use or keep. Originals need one.', example: 'use' },
  { key: 'craft', need: 'no', what: 'Only for originals. The short name of the craft.', example: 'copper' },
  { key: 'life', need: 'no', what: 'Only for originals. How long it lasts, in words.', example: 'Ten years and more' },
  { key: 'life_days', need: 'no', what: 'Only for originals. The same as a number of days.', example: '3650' },
];
export const CATEGORY_COLUMNS: Column[] = [
  { key: 'slug', need: 'no', what: 'The last part of the web address. Left empty it is made from the name.', example: 'bottles' },
  { key: 'name', need: 'new', what: 'The name people see.', example: 'Bottles and flasks' },
  { key: 'line', need: 'no', what: 'One short sentence under the name.', example: 'Hot for the commute, cold by the desk.' },
  { key: 'order', need: 'no', what: 'Position in the cabinet, from 1. New ones go to the end if this is empty.', example: '4' },
  { key: 'image', need: 'no', what: 'One picture key, upload address or https link.', example: 'copper-bottle' },
  { key: 'drawer', need: 'no', what: 'Address of the open drawer picture. Usually left alone.', example: '' },
  { key: 'active', need: 'no', what: 'yes or no.', example: 'yes' },
];
const field = (column: string) => (column === 'life_days' ? 'lifeDays' : column), column = (f: string) => (f === 'lifeDays' ? 'life_days' : f);
const ALIAS: Record<string, string> = { colors: 'colours', color: 'colours', colour: 'colours', price: 'prices', mark: 'marks', tag: 'tags', lifedays: 'life_days', on: 'active' };
type Kind = 'products' | 'categories';
const COLUMNS: Record<Kind, Column[]> = { products: PRODUCT_COLUMNS, categories: CATEGORY_COLUMNS };

/* ---------- writing ---------- */
export function productCells(p: Product): Record<string, string> {
  return {
    slug: p.slug, name: p.name, category: p.category, range: p.range, blurb: p.blurb, body: p.body, prices: pricesCell(p.prices) + (p.prices.length === 1 ? ' |' : ''), days: String(p.days), images: listCell(p.images), model: p.model,
    colours: coloursCell(p.colours), marks: listCell(p.marks), spec: specCell(p.spec), tags: listCell(p.tags), active: p.active ? 'yes' : 'no', shelf: p.shelf ?? '', craft: p.craft ?? '', life: p.life ?? '', life_days: p.lifeDays === undefined ? '' : String(p.lifeDays),
  };
}
export const categoryCells = (c: Category): Record<string, string> => ({ slug: c.slug, name: c.name, line: c.line, order: String(c.order), image: c.image, drawer: c.drawer, active: c.active ? 'yes' : 'no' });
const sheet = (cols: Column[], rows: Record<string, string>[]) => writeCsv([cols.map(c => c.key), ...rows.map(r => cols.map(c => r[c.key] ?? ''))]);
export const productsCsv = (p: Product[]) => sheet(PRODUCT_COLUMNS, p.map(productCells));
export const categoriesCsv = (c: Category[]) => sheet(CATEGORY_COLUMNS, c.map(categoryCells));
export const catalogueJson = (c: Pick<Catalogue, 'categories' | 'products'>) => JSON.stringify({ categories: c.categories, products: c.products }, null, 1);
export const EXAMPLES: Product[] = [
  { slug: 'example-steel-bottle', name: 'Example steel bottle, 750 ml', category: 'bottles', range: 'everyday', blurb: 'Keeps tea hot for eight hours.', body: 'Double wall steel, with a bamboo lid.\n\nThe second paragraph starts after an empty line.', prices: [[50, 420], [100, 395], [500, 360]], days: 10, images: ['copper-bottle-or-vessel'], model: '', colours: [['Black', '#222222'], ['White', '#f4f4f0']], marks: ['laser engraving', 'uv print'], spec: { Size: '750 ml', Material: 'Steel and bamboo' }, tags: ['travel', 'gym'], active: true },
  { slug: 'example-round-keychain', name: 'Example round keychain', category: 'keychains', range: 'everyday', blurb: 'Zinc alloy with a matt finish.', body: '', prices: [[100, 45]], days: 7, images: [], model: '', colours: [], marks: ['laser engraving'], spec: { Size: '35 mm' }, tags: [], active: false },
];

/* ---------- reading ---------- */
export interface Row { row: number; cells: Record<string, unknown>; raw: string[]; broken?: string }
export interface Source { format: 'csv' | 'json'; head: string[]; products: Row[]; categories: Row[]; ignored: string[] }

export function readSource(bytes: Uint8Array, name: string): Read<Source> {
  if (bytes.length > LIMITS.importBytes) return { ok: false, error: 'The file is larger than 4 MB. Split it into two files and import them one after the other.' };
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return { ok: false, error: 'This is an Excel workbook. In Excel choose File, Save as, CSV UTF-8 and drop that file here.' };
  const text = decode(bytes);
  return /\.json$/i.test(name) || /^\s*[[{]/.test(text) ? readJson(text) : readTable(text);
}
const clean = (h: string, kind?: Kind) => { const k = h.trim().toLowerCase().replace(/[\s-]+/g, '_'); return kind === 'products' && k === 'image' ? 'images' : ALIAS[k] ?? k; };
function readTable(text: string): Read<Source> {
  const r = readCsv(text); if (!r.ok) return r;
  const { head, rows } = r.table, plain = head.map(h => clean(h)), kind: Kind = !plain.includes('prices') && !plain.includes('category') && (plain.includes('line') || plain.includes('order') || plain.includes('drawer')) ? 'categories' : 'products';
  const keys = head.map(h => clean(h, kind)), known = COLUMNS[kind].map(c => c.key);
  if (!keys.includes('slug') && !keys.includes('name')) return { ok: false, error: `The first row should hold the column names, with at least slug or name. This file starts with: ${head.slice(0, 6).join(', ') || 'nothing'}.` };
  const twice = keys.find((k, i) => known.includes(k) && keys.indexOf(k) !== i); if (twice) return { ok: false, error: `The column "${twice}" is there twice. Keep one.` };
  if (rows.length > LIMITS.importRows) return { ok: false, error: `The file has ${rows.length} rows. The most at one time is ${LIMITS.importRows}.` };
  const list = rows.map(({ row, cells }): Row => {
    const o: Record<string, unknown> = {}; keys.forEach((k, i) => { if (known.includes(k) && i < cells.length) o[k] = cells[i]; });
    return { row, cells: o, raw: cells, broken: cells.slice(head.length).some(c => c.trim()) ? `This row has ${cells.length} cells and the heading has ${head.length}. A cell with a comma inside needs quote marks around it.` : undefined };
  });
  return { ok: true, value: { format: 'csv', head, products: kind === 'products' ? list : [], categories: kind === 'categories' ? list : [], ignored: head.filter((h, i) => h && !known.includes(keys[i]) && keys[i] !== 'reason') } };
}
function readJson(text: string): Read<Source> {
  let v: unknown; try { v = JSON.parse(text); } catch (e) { return { ok: false, error: `The JSON cannot be read. ${e instanceof Error ? e.message : ''}` }; }
  const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
  let products: unknown[] = [], categories: unknown[] = [];
  if (Array.isArray(v)) { if (v.some(x => isObj(x) && ('prices' in x || 'category' in x))) products = v; else if (v.some(x => isObj(x) && ('line' in x || 'order' in x))) categories = v; else products = v; }
  else if (isObj(v)) { if (Array.isArray(v.products)) products = v.products; if (Array.isArray(v.categories)) categories = v.categories; }
  if (!products.length && !categories.length) return { ok: false, error: 'There are no products in this file. It should be a list of products, or an object with a list called "products".' };
  if (products.length + categories.length > LIMITS.importRows) return { ok: false, error: `The file has ${products.length + categories.length} items. The most at one time is ${LIMITS.importRows}.` };
  const ignored = new Set<string>();
  const rows = (list: unknown[], kind: Kind) => list.map((x, i): Row => {
    if (!isObj(x)) return { row: i + 1, cells: {}, raw: [JSON.stringify(x)], broken: 'This item is not an object with fields.' };
    const known = [...COLUMNS[kind].map(c => c.key), 'fit'], o: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(x)) { const c = column(ALIAS[k.toLowerCase()] ?? (kind === 'products' && k === 'image' ? 'images' : k)); if (known.includes(c)) o[c] = val; else if (k !== 'reason') ignored.add(k); }
    return { row: i + 1, cells: o, raw: [JSON.stringify(x)] };
  });
  return { ok: true, value: { format: 'json', head: [], products: rows(products, 'products'), categories: rows(categories, 'categories'), ignored: [...ignored] } };
}

/* ---------- comparing ---------- */
export interface Change { field: string; from: string; to: string }
export interface Wrong { row: number; slug: string; column: string; reason: string }
export interface Section<T> { fresh: { row: number; value: T }[]; changed: { row: number; value: T; changes: Change[] }[]; same: number; wrong: Wrong[] }
export interface Plan { products: Section<Product>; categories: Section<Category>; /** https links that still have to be downloaded */ links: string[]; notes: string[] }
export interface PlanOptions {
  mode: 'all' | 'prices';
  /** pictures already downloaded, link to upload address */
  saved?: Record<string, string>;
  /** true when nothing more will be downloaded, so a link without a picture is an error */
  final?: boolean;
  /** why a link could not be downloaded */
  failed?: Record<string, string>;
  /** says why a link can never be downloaded, for example because it points to a private network */
  refuse?: (link: string) => string | null;
  /** picture keys that exist, used for a note about spelling */
  keys?: Set<string>;
}
const BLANK: Product = { slug: '', name: '', category: '', range: 'everyday', blurb: '', body: '', prices: [], days: 0, images: [], model: '', colours: [], marks: [], spec: {}, tags: [], active: true };

function near(word: string, words: string[]): string | undefined {
  const d = (a: string, b: string) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = n; } return p[b.length]; };
  const best = words.map(w => [d(word, w), w] as const).sort((a, b) => a[0] - b[0])[0]; return best && best[0] <= Math.max(2, Math.floor(word.length / 3)) ? best[1] : undefined;
}

export function planImport(cat: Pick<Catalogue, 'products' | 'categories'>, src: Source, opt: PlanOptions): Plan {
  const links: string[] = [], notes: string[] = [], odd = new Set<string>();
  const wantPicture = (raw: string): { ref: string } | { error: string } => {
    const s = raw.trim();
    if (isPictureRef(s)) { if (opt.keys && !s.startsWith('/') && !s.startsWith('https:') && !opt.keys.has(s)) odd.add(s); return { ref: s }; }
    if (/^http:\/\//i.test(s)) return { error: `"${s}" starts with http. Only https links can be downloaded.` };
    if (!/^https:\/\//i.test(s)) return { error: `"${s.slice(0, 80)}" is not a picture key, an upload address or an https link.` };
    try { const u = new URL(s); if (u.username || u.password) return { error: 'A link cannot hold a user name or password.' }; } catch { return { error: `"${s.slice(0, 80)}" is not a full web address.` }; }
    const closed = opt.refuse?.(s); if (closed) return { error: `The picture at ${s} cannot be used. ${closed}` };
    if (opt.saved?.[s]) return { ref: opt.saved[s] };
    if (opt.final) return { error: opt.failed?.[s] ? `The picture at ${s} was not saved. ${opt.failed[s]}` : `The picture at ${s} was not downloaded.` };
    let i = links.indexOf(s); if (i < 0) i = links.push(s) - 1; return { ref: `/uploads/pending-${i}.webp` };
  };
  const say = (v: string) => v.replace(/\/uploads\/pending-(\d+)\.webp/g, (_, i) => links[+i] ?? _);

  /* categories come first, a product may need a new one */
  const categories: Section<Category> = { fresh: [], changed: [], same: 0, wrong: [] }, cats = new Map(cat.categories.map(c => [c.slug, c]));
  if (opt.mode === 'all') {
    let last = Math.max(0, ...cat.categories.map(c => c.order)); const seen = new Map<string, number>();
    for (const r of src.categories) {
      const t = (k: string) => (typeof r.cells[k] === 'string' ? (r.cells[k] as string).trim() : r.cells[k]), slug = String(t('slug') || slugify(String(t('name') ?? ''))).toLowerCase(), bad = (col: string, reason: string) => categories.wrong.push({ row: r.row, slug, column: col, reason });
      if (r.broken) { bad('', r.broken); continue; }
      if (!slug) { bad('name', 'This row has no slug and no name. Fill in one of them.'); continue; }
      if (seen.has(slug)) { bad('slug', `"${slug}" is already on row ${seen.get(slug)}. Keep one of them.`); continue; } seen.set(slug, r.row);
      const old = cats.get(slug), next: Record<string, unknown> = old ? { ...old } : { slug, name: '', line: '', order: 0, image: '', drawer: '', active: true }; let ok = true;
      for (const k of Object.keys(r.cells)) {
        const v = t(k); if (k === 'slug') continue;
        if (k === 'active') { if (typeof v === 'boolean') next.active = v; else if (v !== '' && v != null) { const y = readYes(String(v)); if (y === null) { bad('active', `"${v}" should be yes or no.`); ok = false; } else next.active = y; } }
        else if (k === 'order') { if (v !== '' && v != null) next.order = v; }
        else if (k === 'image' && v) { const p = wantPicture(String(v)); if ('error' in p) { bad('image', p.error); ok = false; } else next.image = p.ref; }
        else next[k] = v ?? '';
      }
      if (!old && !next.order) next.order = ++last;
      const c = checkCategory(next); if (!c.ok) c.problems.forEach(p => bad(p.field, p.message)); if (!c.ok || !ok) continue;
      if (!old) categories.fresh.push({ row: r.row, value: c.value });
      else { const a = categoryCells(old), b = categoryCells(c.value), changes = CATEGORY_COLUMNS.filter(x => a[x.key] !== b[x.key]).map(x => ({ field: x.key, from: a[x.key], to: say(b[x.key]) })); if (changes.length) categories.changed.push({ row: r.row, value: c.value, changes }); else categories.same++; }
      cats.set(slug, c.value);
    }
  } else if (src.categories.length) notes.push('Only prices are read in this mode, so the categories in the file are left alone.');

  const products: Section<Product> = { fresh: [], changed: [], same: 0, wrong: [] }, have = new Map(cat.products.map(p => [p.slug, p])), seen = new Map<string, number>(), all = [...cats.values()];
  const byName = new Map(all.flatMap(c => [[c.slug, c.slug], [c.name.toLowerCase(), c.slug]] as [string, string][]));
  for (const r of src.products) {
    const raw = (k: string) => r.cells[k], str = (k: string) => (typeof raw(k) === 'string' ? (raw(k) as string).trim() : ''), slug = (str('slug') || slugify(str('name'))).toLowerCase(); let ok = true;
    const bad = (col: string, reason: string) => { ok = false; products.wrong.push({ row: r.row, slug, column: col, reason }); };
    if (r.broken) { bad('', r.broken); continue; }
    if (!slug) { bad('name', 'This row has no slug and no name. Fill in one of them.'); continue; }
    if (seen.has(slug)) { bad('slug', `"${slug}" is already on row ${seen.get(slug)}. Keep one of them.`); continue; } seen.set(slug, r.row);
    const old = have.get(slug), next: Record<string, unknown> = { ...(old ?? { ...BLANK, slug }) };
    const read = <T>(k: string, f: (s: string) => Read<T>) => { const v = raw(k); if (typeof v !== 'string') { next[field(k)] = v ?? (k === 'spec' ? {} : []); return; } const x = f(v); if (x.ok) next[field(k)] = x.value; else bad(k, /^\s*\d+:\d\d:\d\d/.test(v) && k === 'prices' ? 'A spreadsheet turned this price into a time. Write it as text with a bar at the end, for example 100:45 |' : x.error); };
    if (opt.mode === 'prices') {
      if (!old) { bad('slug', `There is no product called "${slug}". Choose "add and update" to add new ones.`); continue; }
      if (!('prices' in r.cells) || raw('prices') === '') { bad('prices', 'There is no price in this row.'); continue; }
      read('prices', readPrices);
    } else for (const k of Object.keys(r.cells)) {
      const v = raw(k), blank = v === '' || v === null || v === undefined || (typeof v === 'string' && !v.trim());
      if (k === 'slug') continue;
      if (k === 'prices') read(k, readPrices); else if (k === 'colours') read(k, readColours); else if (k === 'spec') read(k, readSpec);
      else if (k === 'marks' || k === 'tags') read(k, s => ({ ok: true, value: readList(s, true) }));
      else if (k === 'images') {
        const list = typeof v === 'string' ? readList(v) : Array.isArray(v) ? v.map(String) : [], refs: string[] = [];
        for (const x of list) { const p = wantPicture(x); if ('error' in p) bad('images', p.error); else refs.push(p.ref); } next.images = refs;
      }
      else if (k === 'category') { const c = String(v ?? '').trim(), hit = byName.get(c.toLowerCase()); if (!c) bad(k, 'The category is empty. Write its name.'); else if (!hit) { const n = near(c.toLowerCase(), [...byName.keys()]); bad(k, `There is no category called "${c}". ${n ? `Did you mean "${byName.get(n)}"?` : 'Add it on the Categories page first.'}`); } else next.category = hit; }
      else if (k === 'active') { if (typeof v === 'boolean') next.active = v; else if (!blank) { const y = readYes(String(v)); if (y === null) bad(k, `"${v}" should be yes or no.`); else next.active = y; } }
      else if (k === 'range') { if (!blank) next.range = String(v).trim().toLowerCase(); }
      else if (k === 'shelf') { if (blank) delete next.shelf; else { const s = String(v).trim().toLowerCase(); if (!SHELVES.includes(s as never)) bad(k, `"${v}" should be finish, use or keep.`); else next.shelf = s; } }
      else if (k === 'days') { if (!blank) next.days = v; else if (!old) bad(k, 'Write how many working days it takes.'); }
      else if (k === 'life_days') { if (blank) delete next.lifeDays; else next.lifeDays = v; }
      else if (k === 'craft' || k === 'life') { if (blank) delete next[k]; else next[k] = v; }
      else next[k] = v ?? '';
    }
    if (!old) for (const c of PRODUCT_COLUMNS) if (c.need === 'new' && !(c.key in r.cells)) bad(c.key, `A new product needs the column "${c.key}".`);
    // say everything that is wrong with a row at once, but each column only once
    const told = new Set(products.wrong.filter(w => w.row === r.row).map(w => w.column));
    if (!old && !told.has('prices') && Array.isArray(next.prices) && !next.prices.length) { bad('prices', 'A new product needs a price, for example 50:120 | 100:105.'); told.add('prices'); }
    const c = checkProduct(next); if (!c.ok) c.problems.forEach(p => { const col = column(p.field); if (!told.has(col)) bad(col, p.message); }); if (!c.ok || !ok) continue;
    const fits = productFits(c.value, all); if (fits.length) { fits.forEach(p => bad(p.field, p.message)); continue; }
    if (!old) { products.fresh.push({ row: r.row, value: c.value }); continue; }
    const a = productCells(old), b = productCells(c.value), changes: Change[] = PRODUCT_COLUMNS.filter(x => a[x.key] !== b[x.key]).map(x => ({ field: x.key, from: a[x.key], to: say(b[x.key]) }));
    const fit = (p: Product) => Object.entries(p.fit ?? {}).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, n]) => `${k}: ${n}`).join(' | '); if (fit(old) !== fit(c.value)) changes.push({ field: 'fit', from: fit(old), to: fit(c.value) });
    if (changes.length) products.changed.push({ row: r.row, value: c.value, changes }); else products.same++;
  }
  if (src.ignored.length) notes.push(`These columns are not used and were left out: ${src.ignored.join(', ')}.`);
  if (odd.size) notes.push(`These picture keys are not on the site yet. Check the spelling: ${[...odd].slice(0, 12).join(', ')}${odd.size > 12 ? ` and ${odd.size - 12} more` : ''}.`);
  return { products, categories, links, notes };
}

/** The wrong rows as they were in the file, with a column that says why. */
export function wrongFile(src: Source, plan: Plan): { name: string; text: string } | null {
  const why = (rows: Row[], wrong: Wrong[]) => { const m = new Map<number, string[]>(); wrong.forEach(w => m.set(w.row, [...(m.get(w.row) ?? []), w.column ? `${w.column}: ${w.reason}` : w.reason])); return rows.filter(r => m.has(r.row)).map(r => ({ r, reason: m.get(r.row)!.join(' ') })); };
  const p = why(src.products, plan.products.wrong), c = why(src.categories, plan.categories.wrong); if (!p.length && !c.length) return null;
  if (src.format === 'json') { const out = (l: typeof p) => l.map(x => { let v: unknown; try { v = JSON.parse(x.r.raw[0]); } catch { v = x.r.raw[0]; } return v && typeof v === 'object' && !Array.isArray(v) ? { ...v, reason: x.reason } : { value: v, reason: x.reason }; }); return { name: 'rows-to-fix.json', text: JSON.stringify({ ...(c.length ? { categories: out(c) } : {}), ...(p.length ? { products: out(p) } : {}) }, null, 1) }; }
  const keep = src.head.map((h, i) => [clean(h), i] as const).filter(([h]) => h !== 'reason').map(([, i]) => i);
  return { name: 'rows-to-fix.csv', text: writeCsv([[...keep.map(i => src.head[i]), 'reason'], ...[...p, ...c].map(x => [...keep.map(i => x.r.raw[i] ?? ''), x.reason])]) };
}
