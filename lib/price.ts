import { RULES } from './site.ts';

export type Tiers = [number, number][];
/** the few settings that prices and dates need */
export interface Terms { boxPrice: number; shipHome: number; shipOffice: number; setup: number; setupFree: number; sampleDays: number; transitDays: number }

/** paise are shown only on very small prices, such as a pen at ₹6.50 */
export const inr = (n: number) => '₹' + (n < 100 && Math.abs(n - Math.round(n)) > 0.01 ? n.toFixed(2) : Math.round(n).toLocaleString('en-IN'));
const tidy = (n: number) => (n < 40 ? Math.round(n * 4) / 4 : n < 200 ? Math.round(n) : n < 1000 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10);

/** Reads a price between two listed quantities. It eases down, so one more piece never makes the order cheaper by a jump. */
function along(t: Tiers, q: number): number {
  if (!t.length) return 0;
  if (q <= t[0][0]) return t[0][1];
  for (let i = 0; i < t.length - 1; i++) {
    const [a, x] = t[i], [b, y] = t[i + 1];
    if (q === b) return y;
    if (q < b) return x + (y - x) * (Math.log(q / a) / Math.log(b / a));
  }
  return t[t.length - 1][1];
}
export const priceAt = (t: Tiers, q: number) => { const n = along(t, q); return t.some(([, p]) => p === n) ? n : tidy(n); };
export const smallest = (t: Tiers) => t[0]?.[0] ?? 1;
export const lowest = (t: Tiers) => Math.min(...t.map(x => x[1]));
export const boxAt = (s: Terms, q: number) => Math.round((s.boxPrice * along(RULES.steps, q)) / 10) * 10;
export const clampQty = (q: number, min = 1) => Math.min(RULES.max, Math.max(min, Math.round(q) || min));
export const setupFee = (s: Terms, q: number) => (q >= s.setupFree ? 0 : s.setup);
/** The extra days are written for handwork. A printed mug that takes 6 days grows much less. */
export const makeDays = (base: number, q: number) => base + Math.round(RULES.extra.reduce((d, [n, v]) => (q >= n ? v : d), 0) * Math.min(1, base / 15));
export const totalDays = (s: Terms, base: number, q: number) => s.sampleDays + makeDays(base, q) + s.transitDays;

/** One box of several pieces, packed. */
export function quote(s: Terms, pieces: Tiers[], q: number, { box = true, homes = true } = {}) {
  const lines = pieces.map(t => priceAt(t, q)), pack = box ? boxAt(s, q) : 0, per = lines.reduce((a, b) => a + b, 0) + pack;
  const delivery = (homes ? s.shipHome : s.shipOffice) * q, setup = setupFee(s, q);
  return { lines, pack, per, delivery, setup, goods: per * q, total: per * q + delivery + setup };
}
/** Working days only. Weekends are skipped, public holidays are not known here. */
export function addDays(from: Date, n: number): Date {
  const d = new Date(from), s = Math.sign(n);
  for (let k = Math.abs(n); k > 0;) { d.setDate(d.getDate() + s); if (d.getDay() % 6) k--; }
  return d;
}
export const sayDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
/** Forwards from today, or backwards from the day everything should arrive. */
export function plan(s: Terms, base: number, q: number, arrive?: Date) {
  const make = makeDays(base, q);
  if (arrive) { const packed = addDays(arrive, -s.transitDays), approve = addDays(packed, -make); return { start: addDays(approve, -s.sampleDays), approve, packed, arrive }; }
  const start = new Date(), approve = addDays(start, s.sampleDays), packed = addDays(approve, make);
  return { start, approve, packed, arrive: addDays(packed, s.transitDays) };
}
