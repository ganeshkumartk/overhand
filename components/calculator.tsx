'use client';
import { useState, useSyncExternalStore } from 'react';
import { addLine } from '@/lib/list';
import { setNeed, useNeed } from '@/lib/need';
import { boxAt, inr, plan, priceAt, quote, sayDate, setupFee, smallest, totalDays, type Tiers } from '@/lib/price';
import { useShop } from './shop-context';
import { Stepper } from './buy';
import { Button, Rows } from './ui';

export interface Choice { slug: string; name: string; group: string; boxed: boolean; items: { slug: string; name: string; prices: Tiers }[]; days: number }
const never = () => () => {};
/** Every line of a price, for any product or box, at any quantity. */
export function Calculator({ choices }: { choices: Choice[] }) {
  const { settings: s } = useShop(), { people } = useNeed(), [slug, setSlug] = useState(choices[0].slug), [homes, setHomes] = useState(false), [added, setAdded] = useState(''), browser = useSyncExternalStore(never, () => true, () => false);
  const c = choices.find(x => x.slug === slug)!, min = c.boxed ? 10 : smallest(c.items[0].prices), q = Math.max(min, people), t = quote(s, c.items.map(i => i.prices), q, { box: c.boxed, homes }), p = plan(s, c.days, q), pad = 'p-[clamp(20px,2.4vw,36px)]', key = `${slug}${q}`, n = q.toLocaleString('en-IN');
  return (
    <div className="tray">
      <div className={pad}><div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 sm:col-span-2"><span className="text-[.95rem] text-soft">What</span><select className="field field-select" value={slug} onChange={e => setSlug(e.target.value)}>{[...new Set(choices.map(x => x.group))].map(g => <optgroup key={g} label={g}>{choices.filter(x => x.group === g).map(x => <option key={x.slug} value={x.slug}>{x.name}</option>)}</optgroup>)}</select></label>
        <Stepper value={q} min={min} onChange={v => setNeed({ people: v })} /><label className="grid content-start gap-1.5"><span className="text-[.95rem] text-soft">Send to</span><select className="field field-select" value={homes ? 'homes' : 'one'} onChange={e => setHomes(e.target.value === 'homes')}><option value="one">One office</option><option value="homes">Each person&apos;s address</option></select></label></div>
        <Rows className="mt-6" rows={[...c.items.map((g, i) => [g.name, inr(priceAt(g.prices, q) && t.lines[i])] as [string, string]), ...(c.boxed ? [['Box, lining, rope, name card', inr(boxAt(s, q))] as [string, string]] : []), [`${n} at ${inr(t.per)}`, inr(t.goods)], ['Delivery', inr(t.delivery)], ['Preparing your mark, once', setupFee(s, q) ? inr(t.setup) : `Free from ${s.setupFree}`]]} /></div>
      <div className={`grid content-center ${pad}`} aria-live="polite"><div className="font-display text-figure font-medium tracking-[-.05em] tabular-nums">{inr(t.total)}</div><p className="mt-2 text-soft">for {n}, delivered, before GST. That is {inr(t.total / q)} a person.</p><Button className="mt-5 w-fit" onClick={() => { addLine({ name: c.name, items: c.items.map(i => i.slug), boxed: c.boxed, qty: q, href: `/${c.boxed ? 'boxes' : 'gifts'}/${c.slug}` }); setAdded(key); }}>{added === key ? 'Added to your list' : 'Add to your list'}</Button></div>
      <div className={`grid content-center ${pad}`}><h3>{browser ? `Could arrive by ${sayDate(p.arrive)}` : `${totalDays(s, c.days, q)} working days`}</h3><p className="mt-2 text-soft">{browser ? `If you start today. Sample ready by ${sayDate(p.approve)}, packed by ${sayDate(p.packed)}. Public holidays are not counted.` : 'From today to their door.'}</p></div>
    </div>
  );
}
