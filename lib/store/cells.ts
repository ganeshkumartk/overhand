// How prices, colours, facts and lists are written in one cell of a spreadsheet, and read back. Safe to use in the browser.
export type Read<T> = { ok: true; value: T } | { ok: false; error: string };
const yes = <T>(value: T): Read<T> => ({ ok: true, value }), no = (error: string): Read<never> => ({ ok: false, error });

/** splits on | but not on \| */
export function splitPipes(s: string): string[] {
  const out: string[] = []; let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && (s[i + 1] === '|' || s[i + 1] === '\\' || s[i + 1] === ':')) { cur += s[i] + s[++i]; continue; }
    if (s[i] === '|') { out.push(cur); cur = ''; } else cur += s[i];
  }
  return [...out, cur].map(x => x.trim()).filter(Boolean);
}
const hide = (s: string, colon = false) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/:/g, colon ? '\\:' : ':');
const show = (s: string) => s.replace(/\\([|\\:])/g, '$1');

export const listCell = (a: string[]) => a.map(x => hide(x)).join(' | ');
export const readList = (s: string, commas = false) => (commas ? splitPipes(s).flatMap(x => x.split(',')).map(x => x.trim()).filter(Boolean) : splitPipes(s)).map(show);

/** "50:120 | 100:105 | 500:92" */
export const pricesCell = (p: [number, number][]) => p.map(([q, r]) => `${q}:${r}`).join(' | ');
const num = (s: string) => { const t = s.replace(/[₹,\s]/g, '').replace(/^(rs\.?|inr)/i, ''); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
export function readPrices(s: string): Read<[number, number][]> {
  const out: [number, number][] = [];
  for (const part of splitPipes(s)) {
    const bits = part.split(':'); if (bits.length !== 2) return no(`"${part}" is not a price. Write quantity:price, for example 50:120.`);
    const q = num(bits[0]), r = num(bits[1]);
    if (Number.isNaN(q)) return no(`"${bits[0].trim()}" is not a quantity. Use a whole number such as 50.`);
    if (Number.isNaN(r)) return no(`"${bits[1].trim()}" is not a price. Use a number in rupees such as 120.`);
    out.push([q, r]);
  }
  return yes(out);
}
/** "Black #222222 | White #f4f4f0" */
export const coloursCell = (c: [string, string][]) => c.map(([n, h]) => `${hide(n)} ${h}`).join(' | ');
export function readColours(s: string): Read<[string, string][]> {
  const out: [string, string][] = [];
  for (const part of splitPipes(s)) {
    const m = part.match(/^(.+?)\s+(#[0-9a-f]{3}|#[0-9a-f]{6})$/i);
    if (!m) return no(`"${part}" is not a colour. Write a name and a hex value, for example Black #222222.`);
    out.push([show(m[1].trim()), longHex(m[2])]);
  }
  return yes(out);
}
export const longHex = (h: string) => (h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h).toLowerCase();
/** "Size: A5 | Pages: 160" */
export const specCell = (s: Record<string, string>) => Object.entries(s).map(([k, v]) => `${hide(k, true)}: ${hide(v)}`).join(' | ');
export function readSpec(s: string): Read<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const part of splitPipes(s)) {
    let at = -1; for (let i = 0; i < part.length; i++) { if (part[i] === '\\') { i++; continue; } if (part[i] === ':') { at = i; break; } }
    if (at < 1) return no(`"${part}" is not a fact. Write a name, a colon and the value, for example Size: A5.`);
    const k = show(part.slice(0, at)).trim(); if (Object.hasOwn(out, k)) return no(`"${k}" is there twice. Keep one.`);
    out[k] = show(part.slice(at + 1)).trim();
  }
  return yes(out);
}
/** on, yes, true, 1 */
export function readYes(s: string): boolean | null {
  const t = s.trim().toLowerCase(); return ['yes', 'y', 'true', '1', 'on'].includes(t) ? true : ['no', 'n', 'false', '0', 'off'].includes(t) ? false : null;
}

/** New price for every step after a change in percent, to the nearest 1, 5 or 10 rupees. */
export function shiftPrices(prices: [number, number][], percent: number, nearest = 1): [number, number][] {
  return prices.map(([q, p]) => [q, Math.max(nearest, Math.round((p * (100 + percent)) / 100 / nearest) * nearest)]);
}
