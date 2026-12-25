'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Card } from '@/lib/data';
import { setNeed, useNeed } from '@/lib/need';
import { inr, priceAt, smallest } from '@/lib/price';
import { BUDGETS } from '@/lib/site';
import { Photo } from './photo';
import { useShop } from './shop-context';

const STEPS = [20, 50, 100, 200, 350, 600, 1000, 2000, 3500];
/** "What does this much get me?" One slider from the cheapest pen to the good things. */
export function Ladder({ gifts }: { gifts: Card[] }) {
  const { people } = useNeed(), { drawers } = useShop(), [at, setAt] = useState(3), cap = STEPS[at], under = at ? STEPS[at - 1] : 0;
  const shown = useMemo(() => {
    const near = gifts.map(g => ({ g, p: priceAt(g.prices, people), late: smallest(g.prices) > people })).filter(x => x.p <= cap && x.p > under * 0.72).sort((a, b) => +a.late - +b.late || b.p - a.p), out: typeof near = [], seen = new Set<string>();
    for (const x of near) if (!seen.has(x.g.category)) { seen.add(x.g.category); out.push(x); } for (const x of near) if (out.length < 8 && !out.includes(x)) out.push(x); return out.slice(0, 8);
  }, [gifts, people, cap, under]);
  return (
    <div>
      <div className="grid items-end gap-x-14 gap-y-3 md:grid-cols-[auto_1fr]"><p className="font-display text-figure font-medium tracking-[-.05em] tabular-nums" aria-live="polite">{inr(cap)}</p>
        <div><input type="range" aria-label="Budget for each person" aria-valuetext={`up to ${inr(cap)}`} min={0} max={STEPS.length - 1} step={1} value={at} onChange={e => setAt(+e.target.value)} className="bead" /><div aria-hidden className="flex justify-between text-small text-soft tabular-nums">{STEPS.map((s, i) => <span key={s} className={i % 2 ? 'max-md:hidden' : ''}>{inr(s)}</span>)}</div></div></div>
      <ul className="mt-9 grid grid-cols-2 gap-x-[clamp(14px,1.8vw,28px)] gap-y-9 md:grid-cols-4">{shown.map(({ g, p }) => <li key={g.slug} className="animate-rise"><Link href={`/gifts/${g.slug}`} className="group block"><Photo name={g.image} alt={g.name} sizes="(max-width:700px) 50vw, 25vw" frame="aspect-square rounded-sm" /><span className="mt-3 block font-display text-h4 font-medium tracking-tight">{g.name}</span><span className="tabular-nums">{inr(p)}<span className="text-soft"> each for {Math.max(people, smallest(g.prices)).toLocaleString('en-IN')}</span></span></Link></li>)}</ul>
      <p className="mt-9"><Link href="/gifts" onClick={() => setNeed({ budget: BUDGETS.find(b => b >= cap) ?? 0 })} className="link">Everything up to {inr(BUDGETS.find(b => b >= cap) ?? cap)}</Link>, across {drawers.length} categories</p>
    </div>
  );
}
