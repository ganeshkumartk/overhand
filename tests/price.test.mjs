import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { addDays, clampQty, inr, lowest, makeDays, plan, priceAt, quote, smallest, totalDays } from '../lib/price.ts';
import { floor, pick } from '../lib/pick.ts';
import { WHO } from '../lib/brand.ts';
import { BOX_BUDGETS, RULES } from '../lib/site.ts';

const seed = f => JSON.parse(readFileSync(new URL(`../data/seed/${f}`, import.meta.url)));
const settings = seed('settings.json'), originals = seed('originals.json'), boxes = seed('boxes.json'), categories = seed('categories.json');
const everyday = readdirSync(new URL('../data/seed/', import.meta.url)).filter(f => /^products-.*\.json$/.test(f)).flatMap(seed), all = [...originals, ...everyday];

test('listed quantities give the listed price and prices only fall', () => {
  for (const p of all) {
    for (const [q, r] of p.prices) assert.equal(priceAt(p.prices, q), r, `${p.slug} at ${q}`);
    for (let i = 1; i < p.prices.length; i++) { assert.ok(p.prices[i][0] > p.prices[i - 1][0], p.slug); assert.ok(p.prices[i][1] <= p.prices[i - 1][1], p.slug); }
    assert.equal(priceAt(p.prices, 1), p.prices[0][1]); assert.equal(priceAt(p.prices, 99999), lowest(p.prices));
  }
});
test('one more piece never makes the whole order clearly cheaper', () => {
  for (const p of all) { let top = 0; for (let q = smallest(p.prices); q <= 1200; q++) { const t = priceAt(p.prices, q) * q; assert.ok(t > top * 0.94, `${p.slug} at ${q}: ${t} after ${top}`); top = Math.max(top, t); } }
});
test('a quote adds up', () => {
  const t = quote(settings, [[[10, 400], [25, 380]], [[10, 700], [25, 690]], [[10, 560], [25, 540]]], 25);
  assert.equal(t.per, 380 + 690 + 540 + t.pack); assert.equal(t.goods, t.per * 25); assert.equal(t.setup, settings.setup); assert.equal(t.delivery, settings.shipHome * 25); assert.equal(t.total, t.goods + t.setup + t.delivery);
  assert.equal(quote(settings, [[[10, 400]]], settings.setupFree).setup, 0); assert.equal(quote(settings, [[[10, 400]]], 25, { box: false }).pack, 0);
});
test('dates skip weekends and work in both directions', () => {
  assert.equal(addDays(new Date(2027, 0, 1), 1).getDay(), 1);
  const p = plan(settings, 15, 50, new Date(2027, 9, 22)); assert.ok(p.start < p.approve && p.approve < p.packed && p.packed < p.arrive);
  assert.equal(makeDays(15, 99), 15); assert.equal(makeDays(15, 100), 21); assert.equal(totalDays(settings, 15, 50), settings.sampleDays + 15 + settings.transitDays);
});
test('the picker respects the budget and what to leave out', () => {
  for (const w of WHO) for (const b of BOX_BUDGETS) {
    const r = pick(settings, originals, w.id, b, 40);
    for (const t of r) { assert.ok(t.per <= b); assert.deepEqual(t.items.map(i => i.shelf), ['finish', 'use', 'keep']); }
    if (!r.length) assert.ok(floor(settings, originals, w.id, 40) > b * 0.8, `${w.id} ${b}`);
  }
  assert.ok(pick(settings, originals, 'clients', 6500, 40, 3, ['leather']).every(t => t.items.every(i => i.craft !== 'leather')));
});
test('the catalogue is whole', () => {
  assert.equal(new Set(all.map(p => p.slug)).size, all.length); assert.ok(categories.length >= 20);
  const cats = new Set(categories.map(c => c.slug)); for (const p of all) assert.ok(cats.has(p.category), `${p.slug}: ${p.category}`);
  for (const b of boxes) assert.deepEqual(b.items.map(s => originals.find(g => g.slug === s)?.shelf), ['finish', 'use', 'keep'], b.slug);
  assert.equal(clampQty(-3), 1); assert.equal(clampQty(1e9), RULES.max); assert.equal(inr(125000), '₹1,25,000');
});
