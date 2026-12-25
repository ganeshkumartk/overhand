// One strict check for each kind of thing that can be saved. Every write goes through these, on the server. Messages are shown to people as they are.
import type { Brief, Category, GiftBox, Mark, Product, Settings, Shelf, Who } from './types.ts';
import { CLOTHS, SHIP, type Offer, type Wish } from '../journey.ts';
import { longHex } from './cells.ts';
import { isModelRef, isPictureRef } from './pictures.ts';
import { CLOTHS as BOX_CLOTHS, LIMITS, MARKS, SHELVES, WHO } from './rules.ts';

export interface Problem { field: string; message: string }
export type Checked<T> = { ok: true; value: T } | { ok: false; problems: Problem[] };

class Check {
  problems: Problem[] = [];
  src: Record<string, unknown>;
  constructor(v: unknown) { this.src = v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {}; if (this.src !== v) this.add('', 'This is not readable. Reload the page and try again.'); }
  add(field: string, message: string) { this.problems.push({ field, message }); }
  text(field: string, label: string, max: number, { need = false, lines = false } = {}): string {
    const v = this.src[field]; if (v === undefined || v === null) { if (need) this.add(field, `${label} is empty. Write something here.`); return ''; }
    if (typeof v !== 'string') { this.add(field, `${label} should be text.`); return ''; }
    const s = tidy(v, lines); if (need && !s) this.add(field, `${label} is empty. Write something here.`);
    if (s.length > max) this.add(field, `${label} is ${s.length} letters long. The most is ${max}.`);
    return s;
  }
  number(field: string, label: string, min: number, max: number, whole = true): number {
    const v = this.src[field], n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(/[₹,\s]/g, '')) : NaN;
    if (!Number.isFinite(n)) { this.add(field, `${label} should be a number.`); return min; }
    if (whole && !Number.isInteger(n)) this.add(field, `${label} should be a whole number.`);
    if (n < min || n > max) this.add(field, `${label} should be from ${min.toLocaleString('en-IN')} to ${max.toLocaleString('en-IN')}.`);
    return n;
  }
  slug(field = 'slug', label = 'The web address name'): string {
    const s = this.text(field, label, LIMITS.slug, { need: true });
    if (s && !isSlug(s)) this.add(field, `${label} "${s}" can only have small letters, numbers and single hyphens, for example steel-bottle.`);
    return s;
  }
  flag(field: string): boolean { const v = this.src[field]; if (typeof v !== 'boolean') { this.add(field, 'Say whether this is on or off.'); return false; } return v; }
  list(field: string, label: string, max: number): unknown[] {
    const v = this.src[field] ?? []; if (!Array.isArray(v)) { this.add(field, `${label} should be a list.`); return []; }
    if (v.length > max) this.add(field, `There are ${v.length} ${label.toLowerCase()}. The most is ${max}.`);
    return v.slice(0, max);
  }
  picture(field: string): string {
    const s = this.text(field, 'The picture', 400); if (s && !isPictureRef(s)) this.add(field, `"${s}" is not a picture key or an uploaded picture.`); return s;
  }
  done<T>(value: T): Checked<T> { return this.problems.length ? { ok: false, problems: this.problems } : { ok: true, value }; }
}
/** one form of letters, no control characters, no space at the ends */
export function tidy(v: string, lines = false): string {
  const s = v.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u2028\u2029\ufeff]/g, '');
  return (lines ? s.replace(/\t/g, ' ').split('\n').map(l => l.trimEnd()).join('\n').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ')).trim();
}
export const isSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= LIMITS.slug;
const isHex = (s: string) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s);

export function checkCategory(v: unknown): Checked<Category> {
  const c = new Check(v);
  return c.done({
    slug: c.slug(), name: c.text('name', 'The name', LIMITS.name, { need: true }), line: c.text('line', 'The sentence', LIMITS.line),
    order: c.number('order', 'The position', 1, 999), image: c.picture('image'), drawer: c.text('drawer', 'The drawer picture', 400), active: c.flag('active'),
  });
}

/** what is wrong with a list of prices, or null */
export function pricesProblem(p: unknown): string | null {
  if (!Array.isArray(p)) return 'The prices are not readable. Write them as quantity and price.';
  if (p.length > LIMITS.steps) return `There are ${p.length} price steps. The most is ${LIMITS.steps}.`;
  for (let i = 0; i < p.length; i++) {
    const [q, r] = Array.isArray(p[i]) && p[i].length === 2 ? p[i] : [NaN, NaN];
    if (typeof q !== 'number' || !Number.isInteger(q) || q < 1 || q > LIMITS.quantity) return `Step ${i + 1} needs a whole quantity from 1 to 1,00,000.`;
    if (typeof r !== 'number' || !Number.isFinite(r) || r <= 0 || r > LIMITS.price) return `The price at ${q} pieces should be more than 0 and at most ₹10,00,000.`;
    if (Math.abs(r * 100 - Math.round(r * 100)) > 1e-6) return `The price at ${q} pieces has more than two decimals.`;
    if (i && q === p[i - 1][0]) return `The quantity ${q} is there twice. Keep one.`;
    if (i && q < p[i - 1][0]) return `The quantities should go up. ${q} comes after ${p[i - 1][0]}.`;
    if (i && r > p[i - 1][1]) return `The price at ${q} pieces (${r}) is higher than at ${p[i - 1][0]} (${p[i - 1][1]}). A bigger order should cost the same or less for one piece.`;
  }
  return null;
}

export function checkProduct(v: unknown): Checked<Product> {
  const c = new Check(v), s = c.src;
  const range = s.range === 'everyday' || s.range === 'original' ? s.range : (c.add('range', 'Choose everyday or original.'), 'everyday' as const);
  const wrong = pricesProblem(s.prices); if (wrong) c.add('prices', wrong);
  const prices = wrong ? [] : (s.prices as [number, number][]).map(([q, r]) => [q, r] as [number, number]);
  const active = c.flag('active');
  if (active && !wrong && !prices.length) c.add('prices', 'A product needs a price before it can be on. Add one or turn the product off.');
  const images: string[] = [];
  for (const i of c.list('images', 'Pictures', LIMITS.images)) {
    if (typeof i !== 'string' || !isPictureRef(i.trim())) c.add('images', `"${String(i).slice(0, 80)}" is not a picture key or an uploaded picture.`);
    else if (!images.includes(i.trim())) images.push(i.trim());
  }
  const model = c.text('model', 'The 3D model', 400); if (model && !isModelRef(model)) c.add('model', `"${model}" is not a 3D model on this site. Upload a .glb file.`);
  const colours: [string, string][] = [];
  for (const x of c.list('colours', 'Colours', LIMITS.colours)) {
    const [n, h] = Array.isArray(x) ? x : [], name = typeof n === 'string' ? tidy(n) : '';
    if (!name || name.length > 40) c.add('colours', 'Every colour needs a name of at most 40 letters.');
    else if (typeof h !== 'string' || !isHex(h)) c.add('colours', `"${name}" needs a hex value such as #222222.`);
    else if (colours.some(y => y[0].toLowerCase() === name.toLowerCase())) c.add('colours', `"${name}" is there twice. Keep one.`);
    else colours.push([name, longHex(h)]);
  }
  const marks: Mark[] = [];
  for (const m of c.list('marks', 'Marks', MARKS.length)) {
    const k = String(m).trim().toLowerCase() as Mark;
    if (!MARKS.includes(k)) c.add('marks', `"${String(m).slice(0, 40)}" is not a way of marking that we know. Use one of: ${MARKS.join(', ')}.`); else if (!marks.includes(k)) marks.push(k);
  }
  const spec: Record<string, string> = {}, facts = s.spec ?? {};
  if (typeof facts !== 'object' || Array.isArray(facts)) c.add('spec', 'The facts are not readable. Write a name and a value for each.');
  else {
    const all = Object.entries(facts as object); if (all.length > LIMITS.specs) c.add('spec', `There are ${all.length} facts. The most is ${LIMITS.specs}.`);
    for (const [k0, v0] of all.slice(0, LIMITS.specs)) {
      const k = tidy(k0), val = typeof v0 === 'string' || typeof v0 === 'number' ? tidy(String(v0)) : '';
      if (!k || k.length > 40) c.add('spec', 'Every fact needs a name of at most 40 letters, such as Size.');
      else if (k === '__proto__') c.add('spec', 'That name cannot be used.');
      else if (!val) c.add('spec', `"${k}" has no value. Fill it in or remove the row.`);
      else if (val.length > 200) c.add('spec', `The value of "${k}" is longer than 200 letters.`);
      else spec[k] = val;
    }
  }
  const tags: string[] = [];
  for (const t of c.list('tags', 'Tags', LIMITS.tags)) {
    const k = typeof t === 'string' ? tidy(t).toLowerCase() : '';
    if (!k || k.length > 40 || /[,|]/.test(k)) c.add('tags', 'A tag is one or two words with no comma, at most 40 letters.'); else if (!tags.includes(k)) tags.push(k);
  }
  const out: Product = {
    slug: c.slug(), name: c.text('name', 'The name', LIMITS.name, { need: true }), category: c.slug('category', 'The category'), range,
    blurb: c.text('blurb', 'The short text', LIMITS.blurb), body: c.text('body', 'The long text', LIMITS.body, { lines: true }), prices,
    days: c.number('days', 'Working days', 0, LIMITS.days), images, model, colours, marks, spec, tags, active,
  };
  if (s.shelf) { if (SHELVES.includes(s.shelf as Shelf)) out.shelf = s.shelf as Shelf; else c.add('shelf', 'The shelf should be finish, use or keep.'); }
  else if (range === 'original') c.add('shelf', 'An original needs a shelf: finish, use or keep.');
  const craft = c.text('craft', 'The craft', 60); if (craft) { if (isSlug(craft)) out.craft = craft; else c.add('craft', 'The craft is a short name in small letters such as brass.'); }
  const life = c.text('life', 'How long it lasts', 80); if (life) out.life = life;
  if (s.lifeDays !== undefined && s.lifeDays !== null && s.lifeDays !== '') out.lifeDays = c.number('lifeDays', 'Days it lasts', 0, 100000);
  if (s.fit !== undefined && s.fit !== null) {
    const fit: Partial<Record<Who, number>> = {};
    if (typeof s.fit !== 'object' || Array.isArray(s.fit)) c.add('fit', 'Who it suits is not readable.');
    else for (const [k, n] of Object.entries(s.fit as object)) {
      if (!WHO.includes(k as Who)) c.add('fit', `"${k}" is not a group we know. Use one of: ${WHO.join(', ')}.`);
      else if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > LIMITS.fit) c.add('fit', `How well it suits "${k}" should be a whole number from 0 to ${LIMITS.fit}.`);
      else if (n) fit[k as Who] = n;
    }
    if (Object.keys(fit).length) out.fit = fit;
  }
  return c.done(out);
}

export function checkBox(v: unknown): Checked<GiftBox> {
  const c = new Check(v), it = c.src.items;
  const items = (Array.isArray(it) ? it : []).map(x => String(x ?? '').trim());
  if (items.length !== 3) c.add('items', 'A box has three pieces, one from each shelf.');
  items.forEach((x, i) => { if (!isSlug(x)) c.add('items', `Choose the piece ${SHELVES[i] ? `to ${SHELVES[i]}` : ''}.`); });
  const cloth = c.text('cloth', 'The cloth', 40, { need: true }), lining = c.text('lining', 'The lining', 40, { need: true });
  if (cloth && !(cloth in BOX_CLOTHS)) c.add('cloth', `"${cloth}" is not a cloth we know. Use one of: ${Object.keys(BOX_CLOTHS).join(', ')}.`);
  if (lining && !(lining in BOX_CLOTHS)) c.add('lining', `"${lining}" is not a lining we know. Use one of: ${Object.keys(BOX_CLOTHS).join(', ')}.`);
  const occasion = c.text('occasion', 'The occasion', LIMITS.slug); if (occasion && !isSlug(occasion)) c.add('occasion', 'The occasion is the last part of its web address, for example client-gifts.');
  return c.done({ slug: c.slug(), name: c.text('name', 'The name', LIMITS.name, { need: true }), items: items as [string, string, string], line: c.text('line', 'The short line', LIMITS.line), why: c.text('why', 'Why these three', 1200, { lines: true }), occasion, cloth, lining, active: c.flag('active') });
}

const isMail = (s: string) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(s);
export function checkSettings(v: unknown): Checked<Settings> {
  const c = new Check(v), email = c.text('email', 'The email', 200, { need: true }), phone = c.text('phone', 'The phone number', 40), whatsapp = c.text('whatsapp', 'The WhatsApp number', 40);
  if (email && !isMail(email)) c.add('email', 'That is not an email address. It should look like hello@company.in.');
  if (phone && !/^[+\d][\d\s()-]{5,}$/.test(phone)) c.add('phone', 'Write the phone number with digits, for example +91 80 5550 0100.');
  if (whatsapp && !/^[+\d][\d\s()-]{5,}$/.test(whatsapp)) c.add('whatsapp', 'Write the WhatsApp number with the country code, for example +91 98450 00000.');
  return c.done({
    name: c.text('name', 'The company name', LIMITS.name, { need: true }), email, phone, whatsapp, city: c.text('city', 'The city', 60), hours: c.text('hours', 'The opening hours', 120),
    boxPrice: c.number('boxPrice', 'The box price', 0, LIMITS.price, false), shipHome: c.number('shipHome', 'Delivery to homes', 0, LIMITS.price, false), shipOffice: c.number('shipOffice', 'Delivery to one office', 0, LIMITS.price, false),
    setup: c.number('setup', 'The setup cost', 0, LIMITS.price, false), setupFree: c.number('setupFree', 'The free setup quantity', 0, LIMITS.quantity), sampleDays: c.number('sampleDays', 'Sample days', 0, 90), transitDays: c.number('transitDays', 'Delivery days', 0, 90),
  });
}

/** What a visitor sends. The id, time and status are added by the server. */
export function checkBrief(v: unknown): Checked<Pick<Brief, 'name' | 'company' | 'email' | 'phone' | 'note' | 'summary' | 'wish'>> {
  const c = new Check(v), email = c.text('email', 'The email', 200, { need: true });
  if (email && !isMail(email)) c.add('email', 'That is not an email address. It should look like name@company.in.');
  const wish = checkWish(c.src.wish);
  return c.done({ name: c.text('name', 'Your name', 120, { need: true }), company: c.text('company', 'The company', 160, { need: true }), email, phone: c.text('phone', 'The phone number', 40), note: c.text('note', 'The note', 4000, { lines: true }), summary: c.text('summary', 'The list', 6000, { lines: true }), ...(wish && { wish }) });
}
/** The choices that come with an enquiry. Anything odd is dropped rather than refused: it must never block a sale. */
export function checkWish(v: unknown): Wish | undefined {
  if (!v || typeof v !== 'object') return undefined; const w = v as Record<string, unknown>;
  const str = (k: string, max: number, lines = false) => (typeof w[k] === 'string' ? tidy(w[k] as string, lines).slice(0, max) : ''), num = (k: string, max: number) => Math.min(max, Math.max(0, Math.round(Number(w[k])) || 0));
  return { season: str('season', 60), people: num('people', 50000), budget: num('budget', 1_000_000), by: isDay(str('by', 10)) ? str('by', 10) : '', ship: SHIP.find(x => x[0] === w.ship)?.[0] ?? 'office', cloth: CLOTHS.find(x => x[0] === w.cloth)?.[0] ?? '', logo: w.logo === true, names: w.names === true, card: str('card', 300, true) };
}
export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export function checkOffer(v: unknown): Checked<Omit<Offer, 'at'>> {
  const c = new Check(v), day = (k: string, label: string) => { const s = c.text(k, label, 10); if (s && !isDay(s)) c.add(k, `${label} should be a date.`); return s; };
  return c.done({ each: c.number('each', 'The price for one person', 1, 1_000_000, false), people: c.number('people', 'The number of people', 1, 50000), extras: c.number('extras', 'Setup and delivery', 0, 50_000_000, false), validTill: day('validTill', 'Good until'), arriveBy: day('arriveBy', 'Arrives by'), note: c.text('note', 'The note with the quote', 2000, { lines: true }) });
}

/** what is wrong between things: a category that does not exist, a piece on the wrong shelf */
export function productFits(p: Product, categories: Category[]): Problem[] {
  return categories.some(c => c.slug === p.category) ? [] : [{ field: 'category', message: `There is no category called "${p.category}". Add it first or choose another.` }];
}
export function boxFits(b: GiftBox, products: Product[]): Problem[] {
  return b.items.flatMap((s, i) => {
    const p = products.find(x => x.slug === s);
    return !p ? [{ field: 'items', message: `There is no product called "${s}". Choose another piece.` }] : p.shelf !== SHELVES[i] ? [{ field: 'items', message: `${p.name} is not on the shelf "${SHELVES[i]}". Choose a piece from that shelf.` }] : [];
  });
}
