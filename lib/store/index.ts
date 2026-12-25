// The store: everything the website reads and the admin writes. Server only.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { ALL_STAGES, studioName, type Stage } from '../journey.ts';
import { cache } from 'react';
import type { Brief, Catalogue, Category, GiftBox, Product, Settings } from './types.ts';
import { pricesCell, shiftPrices } from './cells.ts';
import { drop, mayUseSeed, put, readAll, readOne, store, write, type Kind } from './db.ts';
import { rupees } from './rules.ts';
import { EMPTY_SETTINGS, readSeed } from './seed.ts';
import type { Plan } from './sheet.ts';
import { boxFits, checkBox, checkBrief, checkOffer, checkCategory, checkProduct, checkSettings, pricesProblem, productFits, tidy, type Problem } from './validate.ts';

export type * from './types.ts';
export { pictureSize, pictureUrl } from './pictures.ts';
export { StoreError } from './db.ts';

/* ---------- reading ---------- */
let fallback: Catalogue | null = null;
function fromSeed(): Catalogue { if (fallback) return fallback; const s = readSeed(); return (fallback = { categories: s.categories.sort((a, b) => a.order - b.order), products: s.products, boxes: s.boxes, settings: s.settings ?? EMPTY_SETTINGS }); }
async function load(): Promise<Catalogue> {
  try {
    const db = await store(), r = await db.execute("SELECT kind, json FROM docs WHERE kind IN ('category', 'product', 'box', 'settings') ORDER BY kind, sort, id"), out: Catalogue = { categories: [], products: [], boxes: [], settings: EMPTY_SETTINGS };
    for (const x of r.rows) { const v = JSON.parse(String(x.json)); if (x.kind === 'category') out.categories.push(v); else if (x.kind === 'product') out.products.push(v); else if (x.kind === 'box') out.boxes.push(v); else out.settings = v; }
    return out;
  } catch (e) { if (!mayUseSeed()) throw e; console.warn(`[store] The database did not open, so the first content from data/seed is used. ${e instanceof Error ? e.message : e}`); return fromSeed(); }
}
/** Everything, on and off. Read once for each request. */
export const getCatalogue: () => Promise<Catalogue> = cache(load);
/** The same without the per-request cache, for actions that write and then read. */
export const readCatalogue = load;
export const getSettings = async (): Promise<Settings> => (await getCatalogue()).settings;
export const getCategories = async (): Promise<Category[]> => (await getCatalogue()).categories;
export const getProduct = async (slug: string): Promise<Product | undefined> => (await getCatalogue()).products.find(p => p.slug === slug);
export const getBox = async (slug: string): Promise<GiftBox | undefined> => (await getCatalogue()).boxes.find(b => b.slug === slug);

/* ---------- the log ---------- */
export interface LogEntry { id: string; at: string; who: string; what: string; detail: string }
const stamp = () => Date.now().toString(36).padStart(9, '0') + randomBytes(5).toString('hex');
const note = (who: string, what: string, detail = '') => { const id = stamp(), v: LogEntry = { id, at: new Date().toISOString(), who, what, detail: detail.slice(0, 600) }; return put('log', id, v, Date.now()); };
const trim = { sql: "DELETE FROM docs WHERE kind = 'log' AND id NOT IN (SELECT id FROM docs WHERE kind = 'log' ORDER BY id DESC LIMIT 500)", args: [] };
export const getLog = async (limit = 20): Promise<LogEntry[]> => (await readAll<LogEntry>('log', 'id DESC', limit)).map(d => d.value);
/** when each thing was last saved, used to notice that somebody else changed it */
export const getTimes = async (kind: Kind): Promise<Record<string, number>> => Object.fromEntries((await readAll(kind)).map(d => [d.id, d.updatedAt]));

/* ---------- writing ---------- */
export type Saved<T = undefined> = { ok: true; value: T } | { ok: false; problems: Problem[] };
const no = (message: string, field = ''): { ok: false; problems: Problem[] } => ({ ok: false, problems: [{ field, message }] });
const done = <T>(value: T): Saved<T> => ({ ok: true, value });

export async function saveCategory(who: string, v: unknown, was: string | null): Promise<Saved<Category>> {
  const c = checkCategory(v); if (!c.ok) return c; const cat = await load(), x = c.value, old = was ? cat.categories.find(o => o.slug === was) : undefined;
  if (was && !old) return no('This category is not there any more. Reload the page.');
  if (x.slug !== was && cat.categories.some(o => o.slug === x.slug)) return no(`The address name "${x.slug}" is already used by another category. Choose another.`, 'slug');
  if (cat.categories.some(o => o.slug !== was && o.name.toLowerCase() === x.name.toLowerCase())) return no(`There is already a category called "${x.name}".`, 'name');
  const moved = was && x.slug !== was ? cat.products.filter(p => p.category === was).map(p => put('product', p.slug, { ...p, category: x.slug })) : [];
  await write(...(was && x.slug !== was ? [drop('category', was)] : []), put('category', x.slug, x, x.order), ...moved, note(who, was ? `Changed the category ${x.name}` : `Added the category ${x.name}`), trim); return done(x);
}
export async function orderCategories(who: string, slugs: string[]): Promise<Saved> {
  const cat = await load(), by = new Map(cat.categories.map(c => [c.slug, c])); if (slugs.length !== by.size || new Set(slugs).size !== by.size || slugs.some(s => !by.has(s))) return no('The list of categories has changed. Reload the page and try again.');
  await write(...slugs.map((s, i) => put('category', s, { ...by.get(s)!, order: i + 1 }, i + 1)), note(who, 'Changed the order of the categories'), trim); return done(undefined);
}
export async function deleteCategory(who: string, slug: string, moveTo: string | null): Promise<Saved> {
  const cat = await load(), c = cat.categories.find(x => x.slug === slug); if (!c) return no('This category is already gone. Reload the page.');
  const inside = cat.products.filter(p => p.category === slug), to = cat.categories.find(x => x.slug === moveTo);
  if (inside.length && (!to || to.slug === slug)) return no(`${c.name} still has ${inside.length} ${inside.length === 1 ? 'product' : 'products'}. Choose a category to move them to.`, 'moveTo');
  await write(drop('category', slug), ...inside.map(p => put('product', p.slug, { ...p, category: to!.slug })), note(who, `Deleted the category ${c.name}`, inside.length ? `${inside.length} products moved to ${to!.name}` : ''), trim); return done(undefined);
}

export async function saveProduct(who: string, v: unknown, was: string | null, seen?: number): Promise<Saved<{ product: Product; updatedAt: number }>> {
  const c = checkProduct(v), cat = await load(); if (!c.ok) return c; const p = c.value, problems = productFits(p, cat.categories); if (problems.length) return { ok: false, problems };
  if (p.slug !== was && cat.products.some(o => o.slug === p.slug)) return no(`The address name "${p.slug}" is already used by another product. Choose another.`, 'slug');
  const used = was ? cat.boxes.filter(b => b.items.includes(was)) : [];
  if (was) {
    const old = await readOne<Product>('product', was); if (!old) return no('This product was deleted in the meantime. Copy what you need and add it as a new product.');
    if (seen && old.updatedAt !== seen) return no('Someone changed this product after you opened it. Reload the page to see the newest version. Your changes here are not saved.');
    if (used.length && p.shelf !== old.value.shelf) return no(`This product is in the box ${used[0].name} as something to ${old.value.shelf}. Change the box first and the shelf after that.`, 'shelf');
  }
  const move = was && was !== p.slug, order = move ? (await readOne('product', was))?.sort : undefined;
  await write(...(move ? [drop('product', was), ...used.map(b => put('box', b.slug, { ...b, items: b.items.map(i => (i === was ? p.slug : i)) }))] : []), put('product', p.slug, p, order), note(who, was ? `Changed ${p.name}` : `Added ${p.name}`), trim);
  return done({ product: p, updatedAt: (await readOne('product', p.slug))!.updatedAt });
}
export async function savePrices(who: string, slug: string, prices: unknown, seen?: string): Promise<Saved<Product>> {
  const p = (await load()).products.find(x => x.slug === slug); if (!p) return no('This product is not there any more. Reload the page.');
  if (seen !== undefined && pricesCell(p.prices) !== seen) return no(`The price of ${p.name} was changed in the meantime. Reload the page to see it.`);
  const bad = pricesProblem(prices); if (bad) return no(bad, 'prices'); const c = checkProduct({ ...p, prices }); if (!c.ok) return c;
  await write(put('product', slug, c.value), note(who, `Changed the price of ${p.name}`, difference(p, c.value)), trim); return done(c.value);
}
/** only the steps that are different */
const difference = (a: Product, b: Product) => a.prices.length === b.prices.length && a.prices.every(([q], i) => q === b.prices[i][0]) ? a.prices.flatMap(([q, r], i) => (r === b.prices[i][1] ? [] : [`${rupees(r)} to ${rupees(b.prices[i][1])} at ${q} pieces`])).join(', ') : `${say(a)} to ${say(b)}`;
const say = (p: Product) => p.prices.map(([q, r]) => `${q} at ${rupees(r)}`).join(', ') || 'no price';
/** turn many on or off, or move them */
export async function updateProducts(who: string, slugs: string[], change: { active?: boolean; category?: string }): Promise<Saved<{ changed: number; skipped: string[] }>> {
  const cat = await load(), want = new Set(slugs), to = change.category !== undefined ? cat.categories.find(c => c.slug === change.category) : undefined, skipped: string[] = [];
  if (change.category !== undefined && !to) return no('That category is not there any more. Reload the page.');
  const next = cat.products.filter(p => want.has(p.slug)).flatMap(p => { const v = { ...p, ...(change.active === undefined ? {} : { active: change.active }), ...(to ? { category: to.slug } : {}) }; if (v.active && !v.prices.length) { skipped.push(p.name); return []; } return v.active !== p.active || v.category !== p.category ? [v] : []; });
  const what = to ? `Moved ${many(next)} to ${to.name}` : `Turned ${change.active ? 'on' : 'off'} ${many(next)}`;
  if (next.length) await write(...next.map(p => put('product', p.slug, p)), note(who, what, next.map(p => p.name).join(', ')), trim); return done({ changed: next.length, skipped });
}
const many = (l: { name: string }[]) => (l.length === 1 ? l[0].name : `${l.length} products`);
/** The same sum as the preview. `seen` holds the prices that were on the screen, so nothing else can be changed by surprise. */
export async function shiftMany(who: string, seen: Record<string, string>, percent: number, nearest: number): Promise<Saved<{ changed: number }>> {
  if (!Number.isFinite(percent) || percent < -90 || percent > 500 || percent === 0) return no('Write a change from -90 to 500 percent, and not 0.', 'percent'); if (![1, 5, 10].includes(nearest)) return no('Round to 1, 5 or 10 rupees.', 'nearest');
  const list = (await load()).products.filter(p => p.slug in seen); if (list.length !== Object.keys(seen).length || list.some(p => pricesCell(p.prices) !== seen[p.slug])) return no('Some of these prices were changed in the meantime. Close this and look at the preview again.');
  const next = list.filter(p => p.prices.length).map(p => ({ ...p, prices: shiftPrices(p.prices, percent, nearest) })); for (const p of next) { const bad = pricesProblem(p.prices); if (bad) return no(`${p.name}: ${bad}`); }
  await write(...next.map(p => put('product', p.slug, p)), note(who, `Changed the prices of ${many(next)} by ${percent > 0 ? '+' : ''}${percent} percent`, next.map(p => p.name).join(', ')), trim); return done({ changed: next.length });
}
export async function deleteProducts(who: string, slugs: string[]): Promise<Saved<{ deleted: number }>> {
  const cat = await load(), want = new Set(slugs), list = cat.products.filter(p => want.has(p.slug)), box = cat.boxes.find(b => b.items.some(i => want.has(i)));
  if (box) return no(`${cat.products.find(p => want.has(p.slug) && box.items.includes(p.slug))?.name} is in the box ${box.name}. Take it out of the box first, or turn the product off.`);
  if (list.length) await write(...list.map(p => drop('product', p.slug)), note(who, `Deleted ${many(list)}`, list.map(p => p.name).join(', ')), trim); return done({ deleted: list.length });
}

export async function saveBox(who: string, v: unknown, was: string | null): Promise<Saved<GiftBox>> {
  const c = checkBox(v), cat = await load(); if (!c.ok) return c; const b = c.value, problems = boxFits(b, cat.products); if (problems.length) return { ok: false, problems };
  if (was && !cat.boxes.some(o => o.slug === was)) return no('This box is not there any more. Reload the page.');
  if (b.slug !== was && cat.boxes.some(o => o.slug === b.slug)) return no(`The address name "${b.slug}" is already used by another box. Choose another.`, 'slug');
  const order = was && was !== b.slug ? (await readOne('box', was))?.sort : undefined;
  await write(...(was && was !== b.slug ? [drop('box', was)] : []), put('box', b.slug, b, order), note(who, was ? `Changed the box ${b.name}` : `Added the box ${b.name}`), trim); return done(b);
}
export async function deleteBox(who: string, slug: string): Promise<Saved> {
  const b = (await load()).boxes.find(x => x.slug === slug); if (!b) return no('This box is already gone. Reload the page.'); await write(drop('box', slug), note(who, `Deleted the box ${b.name}`), trim); return done(undefined);
}
export async function saveSettings(who: string, v: unknown): Promise<Saved<Settings>> {
  const c = checkSettings(v); if (!c.ok) return c; const old = (await load()).settings, diff = (Object.keys(c.value) as (keyof Settings)[]).filter(k => old[k] !== c.value[k]);
  await write(put('settings', 'main', c.value, 0), note(who, 'Changed the settings', diff.map(k => `${k}: ${old[k] || 'empty'} to ${c.value[k] || 'empty'}`).join(', ')), trim); return done(c.value);
}
/** Saves what planImport found. Rows that were wrong are not in the plan. */
export async function applyPlan(who: string, plan: Plan, file: string): Promise<Saved<{ added: number; changed: number }>> {
  const { products: p, categories: c } = plan, added = p.fresh.length + c.fresh.length, changed = p.changed.length + c.changed.length; if (!added && !changed) return done({ added, changed });
  await write(...[...c.fresh, ...c.changed].map(x => put('category', x.value.slug, x.value, x.value.order)), ...[...p.fresh, ...p.changed].map(x => put('product', x.value.slug, x.value)), note(who, `Imported ${tidy(file).slice(0, 80) || 'a file'}`, `${added} added, ${changed} changed`), trim);
  return done({ added, changed });
}

/* ---------- enquiries ---------- */
const settle = (b: Brief): Brief => ((ALL_STAGES as readonly string[]).includes(b.status) ? b : { ...b, status: 'pricing' });
export async function addBrief(v: unknown): Promise<Saved<Brief>> {
  const c = checkBrief(v); if (!c.ok) return c;
  const id = stamp(), at = new Date().toISOString(), key = randomBytes(16).toString('hex'), b: Brief = { id, at, ...c.value, status: 'new', key, thread: [], moved: { new: at } };
  await write(put('brief', id, b, Date.now())); return done(b);
}
export const listBriefs = async (): Promise<Brief[]> => (await readAll<Brief>('brief', 'id DESC')).map(d => settle(d.value));
export const getBrief = async (id: string): Promise<Brief | null> => { const b = await readOne<Brief>('brief', id); return b ? settle(b.value) : null; };
export interface BriefChange { status?: Stage; copy?: Brief['copy']; offer?: unknown; say?: string }
/** who is null when the server itself makes the change */
export async function changeBrief(who: string | null, id: string, change: BriefChange): Promise<Saved<Brief>> {
  const old = await getBrief(id); if (!old) return no('This enquiry is not there any more. Reload the page.');
  const at = new Date().toISOString(), next: Brief = { ...old }, did: string[] = [];
  if (change.copy) next.copy = change.copy;
  if (change.offer !== undefined) {
    const o = checkOffer(change.offer); if (!o.ok) return o;
    next.offer = { ...o.value, at }; next.status = 'quoted'; next.moved = { ...old.moved, quoted: at }; did.push('Sent a quote to');
  }
  if (change.status !== undefined) {
    if (!(ALL_STAGES as readonly string[]).includes(change.status)) return no('Choose one of the stages.');
    next.status = change.status; next.moved = { ...old.moved, [change.status]: at }; did.push(`Moved to ${studioName(change.status).toLowerCase()}:`);
  }
  if (change.say !== undefined) {
    const text = tidy(change.say, true).slice(0, 2000); if (!text) return no('Write the message first.');
    if ((old.thread?.length ?? 0) >= 200) return no('This conversation is full. Carry on by email.');
    next.thread = [...(old.thread ?? []), { at, from: 'studio', text }]; did.push('Wrote to');
  }
  await write(put('brief', id, next), ...(who && did.length ? [note(who, `${did[0]} ${next.company}`)] : [])); return done(next);
}
/** The sender, holding their private key. They may approve a quote or send a message and nothing else. */
export async function senderBrief(id: string, key: string, act?: { say?: string; approve?: boolean }): Promise<Brief | null> {
  const b = await getBrief(id); if (!b?.key || key.length !== b.key.length || !timingSafeEqual(Buffer.from(key), Buffer.from(b.key))) return null;
  if (!act) return b;
  const at = new Date().toISOString(), next: Brief = { ...b };
  const say = act.say === undefined ? '' : tidy(act.say, true).slice(0, 2000);
  if (say && (b.thread?.length ?? 0) < 200) next.thread = [...(b.thread ?? []), { at, from: 'client', text: say }];
  if (act.approve && b.status === 'quoted' && b.offer) { next.status = 'approved'; next.moved = { ...b.moved, approved: at }; }
  await write(put('brief', id, next)); return next;
}
export async function deleteBrief(who: string, id: string): Promise<Saved> { const b = await readOne<Brief>('brief', id); if (b) await write(drop('brief', id), note(who, `Deleted the brief from ${b.value.company}`)); return done(undefined); }

