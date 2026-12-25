'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SHELVES, WHO } from '@/lib/brand';
import type { Card } from '@/lib/data';
import { useNeed } from '@/lib/need';
import { floor, pick, type Trio } from '@/lib/pick';
import { inr, priceAt, quote } from '@/lib/price';
import { BOX_BUDGETS } from '@/lib/site';
import type { Who } from '@/lib/store/types';
import { PackedBox } from './packed-box';
import { useShop } from './shop-context';
import { Button, ButtonLink } from './ui';

/** Three originals in one photograph. The box repacks itself while the sentence is written. */
export function Hero({ originals }: { originals: Card[] }) {
  const { settings } = useShop(), { people } = useNeed(), q = Math.max(10, people);
  const [who, setWho] = useState<Who>('clients'), [money, setMoney] = useState(4500), [turn, setTurn] = useState(0), [touched, setTouched] = useState(false);
  const start = useMemo(() => ['wild-honey', 'leather-notebook', 'brass-bowl'].map(s => originals.find(o => o.slug === s)).filter(x => x !== undefined), [originals]);
  const found = useMemo(() => pick(settings, originals, who, money, q, 4), [settings, originals, who, money, q]), low = !found.length;
  const items: Card[] = !touched && start.length === 3 ? start : ((low ? pick(settings, originals, who, 1e6, q, 1)[0] : found[turn % found.length]).items);
  const { per } = quote(settings, items.map(i => i.prices), q), change = (f: () => void) => { setTouched(true); setTurn(0); f(); };
  return (
    <section className="relative isolate overflow-hidden bg-shell">
      <div className="absolute inset-x-0 top-0 -z-10 overflow-hidden max-lg:h-[min(58svh,92vw)] lg:inset-0"><PackedBox items={items} className="absolute top-1/2 right-0 w-[max(100%,1500px)] -translate-y-1/2 max-lg:right-[-4%] max-lg:w-[172%]" /></div>
      <div className="wrap flex min-h-[min(100svh,880px)] items-center max-lg:min-h-0 max-lg:pt-[min(58svh,92vw)]"><div className="w-full max-w-[560px] py-[clamp(28px,6vh,72px)] lg:w-[42%]">
        <h2>Or a box nobody else can send</h2>
        <p className="mt-4 mb-6 max-w-[46ch] text-lead">Our originals are made by hand in small workshops. Every box holds one thing to finish, one to use and one to keep.</p>
        <p className="font-display text-[clamp(1.45rem,2.3vw,2.05rem)]/[1.5] tracking-[-.03em]">Pack one for <select aria-label="Who it is for" className="blank" value={who} onChange={e => change(() => setWho(e.target.value as Who))}>{WHO.map(w => <option key={w.id} value={w.id}>{w.say}</option>)}</select> at about <select aria-label="Budget for a box" className="blank" value={money} onChange={e => change(() => setMoney(+e.target.value))}>{BOX_BUDGETS.map(b => <option key={b} value={b}>{inr(b)}</option>)}</select></p>
        <div aria-live="polite">
          <ul className="mt-5 border-t border-[#8fa9ae]">{items.map(g => <li key={g.shelf} className="grid grid-cols-[76px_1fr_auto] items-baseline gap-3 border-b border-[#8fa9ae] py-2"><span className="text-[#46514f]">{SHELVES[g.shelf!].name}</span><Link href={`/gifts/${g.slug}`} className="marker justify-self-start">{g.name}</Link><span className="tabular-nums">{inr(priceAt(g.prices, q))}</span></li>)}</ul>
          {low ? (() => { const least = floor(settings, originals, who, q); return least ? <p className="mt-3">Three good pieces for them start at about {inr(least)}. This is the box we would save up for.</p> : null; })() : touched && per < money * .7 && <p className="mt-3">This costs less than you planned. We would rather not fill the box to reach a number.</p>}
          <p className="mt-4 mb-5"><span className="font-display text-[2.1rem]/none font-medium tracking-[-.04em] tabular-nums">{inr(per)}</span> <span className="text-[#3d4745]">a box for {q.toLocaleString('en-IN')}, packed, before GST</span></p></div>
        <div className="flex flex-wrap gap-3"><ButtonLink href={`/studio?box=${items.map(i => i.slug).join('.')}`}>Personalise this box</ButtonLink><Button kind="line" onClick={() => { setTouched(true); setTurn(touched ? turn + 1 : 1); }} disabled={touched && found.length < 2}>Pack another</Button></div>
      </div></div>
    </section>
  );
}
