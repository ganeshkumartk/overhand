// The gifting year. Dates of moon and solar-calendar festivals are for 2027 and need a yearly update; some are confirmed only by moon sighting.
import { CLOTHS } from './journey.ts';
export interface Season { slug: string; name: string; date: string; line: string; story: string; tag: string; cats: string[]; cloth: string; approx?: boolean }
export const SEASONS: Season[] = [
  { slug: 'new-year', name: 'New Year', date: '2027-01-01', tag: 'newyear', cloth: 'Indigo', line: 'A clean desk and a first page.', story: 'Things people start using on the first working day: something to write in, something to drink from, something to plan with.', cats: ['calendars', 'notebooks', 'desk', 'mugs', 'stationery', 'bottles'] },
  { slug: 'pongal-sankranti', name: 'Pongal and Sankranti', date: '2027-01-15', tag: 'pongal', cloth: 'Marigold', line: 'Harvest, sweetness and something for the home.', story: 'A harvest festival wants food and the kitchen: jaggery, good grain, clay and brass, and cloth woven nearby.', cats: ['sweets', 'kitchen', 'coffee-tea', 'snacks', 'textiles', 'decor', 'hampers'] },
  { slug: 'republic-day', name: 'Republic Day', date: '2027-01-26', tag: 'republicday', cloth: 'Leaf', line: 'Made here, in quiet colours.', story: 'Indian made things for an office morning, without flags printed on everything.', cats: ['notebooks', 'eco', 'coffee-tea', 'bags', 'mugs', 'stationery'] },
  { slug: 'womens-day', name: 'Women’s Day', date: '2027-03-08', tag: 'womensday', cloth: 'Rose', line: 'Chosen for a person, not for a category.', story: 'Skip the pink mug. Give something good that a colleague would have bought for herself.', cats: ['wellness', 'bags', 'wallets', 'socks', 'plants', 'audio', 'frames'] },
  { slug: 'eid', name: 'Eid al-Fitr', date: '2027-03-10', tag: 'eid', cloth: 'Peacock', approx: true, line: 'Dates, sweets and a generous table.', story: 'Something to share at home after the fast: dates and nuts, serving ware, fine cloth.', cats: ['sweets', 'hampers', 'glassware', 'kitchen', 'textiles', 'snacks', 'candles'] },
  { slug: 'holi', name: 'Holi', date: '2027-03-22', tag: 'holi', cloth: 'Rose', line: 'Colour, cool drinks and a day outside.', story: 'Bright, washable and outdoors: cloth, bottles, snacks and games for the office lawn.', cats: ['tshirts', 'bottles', 'snacks', 'games', 'caps', 'sweets', 'socks'] },
  { slug: 'ugadi', name: 'Ugadi and Gudi Padwa', date: '2027-04-07', tag: 'ugadi', cloth: 'Leaf', line: 'A new year in the south and west.', story: 'A beginning marked at home with leaves, lamps and something sweet.', cats: ['decor', 'sweets', 'plants', 'textiles', 'kitchen', 'hampers'] },
  { slug: 'independence-day', name: 'Independence Day', date: '2027-08-15', tag: 'independence', cloth: 'Undyed', line: 'Handmade in India, plainly.', story: 'Khadi, cane, seed paper and coffee from our own hills.', cats: ['eco', 'bags', 'coffee-tea', 'notebooks', 'textiles', 'plants'] },
  { slug: 'ganesh-chaturthi', name: 'Ganesh Chaturthi', date: '2027-09-04', tag: 'ganesha', cloth: 'Madder', line: 'Modak, marigold and a lamp.', story: 'Sweet boxes and small things for the pooja shelf, sent a few days early.', cats: ['sweets', 'decor', 'candles', 'kitchen', 'hampers', 'eco'] },
  { slug: 'onam', name: 'Onam', date: '2027-09-12', tag: 'onam', cloth: 'Undyed', line: 'Off-white, gold edge and a full leaf.', story: 'Kerala cloth, brass, banana chips and the things that go on a long table.', cats: ['textiles', 'snacks', 'kitchen', 'decor', 'sweets', 'coffee-tea'] },
  { slug: 'navratri-dussehra', name: 'Navratri and Dussehra', date: '2027-10-09', tag: 'navratri', cloth: 'Peacock', line: 'Nine nights, then the tools are honoured.', story: 'Ayudha Puja is the day for desks and tools. Give something for work and something for the evenings.', cats: ['desk', 'keyboards', 'chargers', 'sweets', 'decor', 'gadgets', 'textiles'] },
  { slug: 'diwali', name: 'Diwali', date: '2027-10-29', tag: 'diwali', cloth: 'Marigold', line: 'The big one. Plan it in August.', story: 'Lamps, sweets and one thing that is still in the house next year.', cats: ['hampers', 'sweets', 'decor', 'candles', 'glassware', 'textiles', 'audio', 'kitchen'] },
  { slug: 'christmas', name: 'Christmas', date: '2027-12-25', tag: 'christmas', cloth: 'Madder', line: 'Cake, cocoa and warm light.', story: 'Plum cake, chocolate, candles and something soft for a cool evening.', cats: ['chocolates', 'candles', 'mugs', 'textiles', 'sweets', 'games', 'glassware'] },
];
/** today in India, as yyyy-mm-dd */
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
/** the year's seasons, the next one first. A date that has passed is moved on a year and marked approximate. */
export function upcoming(now = today()): Season[] {
  return SEASONS.map(s => (s.date >= now ? s : { ...s, date: `${Number(s.date.slice(0, 4)) + 1}${s.date.slice(4)}`, approx: s.date.slice(5) !== '01-01' && !['pongal-sankranti', 'republic-day', 'womens-day', 'independence-day', 'christmas'].includes(s.slug) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
export const daysTo = (date: string, now = today()) => Math.round((Date.parse(date) - Date.parse(now)) / 864e5);
export const niceDay = (d: string, year = true) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', ...(year && { year: 'numeric' }), timeZone: 'UTC' });
/** Confirm by this day for the usual sample, making and courier time. */
export const orderBy = (date: string) => new Date(Date.parse(date) - 24 * 864e5).toISOString().slice(0, 10);

interface Item { slug: string; category: string; tags: string[]; prices: [number, number][] }
export const TIERS = [
  { key: 'small', name: 'Small thanks', line: 'For the whole company, up to ₹300 a person.', lo: 0, hi: 300 },
  { key: 'team', name: 'For the team', line: 'The gift people take home, ₹300 to ₹1,500.', lo: 300, hi: 1500 },
  { key: 'rare', name: 'For those you must impress', line: 'Clients, founders and long service, above ₹1,500.', lo: 1500, hi: Infinity },
];
/** Six things for one tier: tagged for the season first, then from the categories that suit it, never two from one category. */
export function curate<T extends Item>(s: Season, all: T[], lo: number, hi: number, n = 6): T[] {
  const price = (p: T) => p.prices[Math.min(2, p.prices.length - 1)][1];
  // the season's own categories lead; a tag lifts a thing within them, or lets it in last
  const score = (p: T) => { const i = s.cats.indexOf(p.category), tag = p.tags.includes(`season:${s.tag}`) ? 1 : 0; return i < 0 ? tag * 10 : 100 - i + tag * 50; };
  const pool = all.filter(p => price(p) > lo && price(p) <= hi && score(p) > 0).sort((a, b) => score(b) - score(a) || a.slug.localeCompare(b.slug));
  const out: T[] = [], seen = new Set<string>();
  for (const p of pool) if (out.length < n && !seen.has(p.category)) { out.push(p); seen.add(p.category); }
  for (const p of pool) if (out.length < n && !out.includes(p)) out.push(p);
  return out;
}
export const hex = (s: Season) => CLOTHS.find(c => c[0] === s.cloth)?.[1] ?? '#3b2418';
export const dark = (s: Season) => !['Marigold', 'Undyed'].includes(s.cloth);
