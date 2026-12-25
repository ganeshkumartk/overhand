'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Card } from '@/lib/data';
import { useNeed } from '@/lib/need';
import { lowest, priceAt, smallest } from '@/lib/price';
import { Shelf } from './cards';
import { chip } from './ui';

/** A list of products that follows the brief in the header: number of people and budget. */
export function Shop({ gifts, ranges = false }: { gifts: Card[]; ranges?: boolean }) {
  const { people, budget } = useNeed(), [range, setRange] = useState<'' | 'everyday' | 'original'>(''), [sort, setSort] = useState('up'), [colour, setColour] = useState(''), [mark, setMark] = useState(''), [more, setMore] = useState(48);
  const marks = useMemo(() => [...new Set(gifts.flatMap(g => g.marks))].sort(), [gifts]), colours = useMemo(() => { const n = new Map<string, number>(); for (const g of gifts) for (const [c] of g.colours) { const k = c.split(' ').at(-1)!.toLowerCase(); n.set(k, (n.get(k) ?? 0) + 1); } return [...n].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]); }, [gifts]);
  const fits = useMemo(() => gifts.filter(g => (!range || g.range === range) && (!mark || g.marks.includes(mark as never)) && (!colour || g.colours.some(c => c[0].toLowerCase().includes(colour)))).map(g => ({ g, p: priceAt(g.prices, people) })).sort((a, b) => (sort === 'down' ? b.p - a.p : sort === 'small' ? smallest(a.g.prices) - smallest(b.g.prices) || a.p - b.p : a.p - b.p)), [gifts, range, mark, colour, people, sort]);
  const inside = budget ? fits.filter(x => x.p <= budget) : fits, over = fits.length - inside.length, sel = 'field field-select min-h-11 py-2';
  return (
    <>
      <div className="mb-7 flex flex-wrap items-end gap-x-3 gap-y-3" role="group" aria-label="Filter">
        {ranges && <div className="mr-auto flex flex-wrap gap-2 max-md:w-full">{([['', 'Everything'], ['everyday', 'Everyday'], ['original', 'Made only by us']] as const).map(([k, n]) => <button key={k} type="button" className={chip} aria-pressed={range === k} onClick={() => setRange(k)}>{n}</button>)}</div>}
        {!ranges && <p className="mr-auto self-center text-soft" aria-live="polite">{inside.length} {inside.length === 1 ? 'thing' : 'things'}{budget > 0 && ' inside your budget'}</p>}
        {marks.length > 1 && <select aria-label="How it is marked" className={`${sel} w-auto max-sm:flex-1`} value={mark} onChange={e => setMark(e.target.value)}><option value="">Any marking</option>{marks.map(m => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select>}
        {colours.length > 2 && <select aria-label="Colour" className={`${sel} w-auto max-sm:flex-1`} value={colour} onChange={e => setColour(e.target.value)}><option value="">Any colour</option>{colours.map(c => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}</select>}
        <select aria-label="Order" className={`${sel} w-auto max-sm:flex-1`} value={sort} onChange={e => setSort(e.target.value)}><option value="up">Lowest price first</option><option value="down">Highest price first</option><option value="small">Smallest order first</option></select>
      </div>
      {inside.length ? <Shelf gifts={inside.slice(0, more).map(x => x.g)} /> : <p className="max-w-[60ch] py-6 text-lead">Nothing here fits that budget for {people} people.{fits.length > 0 && <> The nearest is {fits[0].g.name.toLowerCase()} at ₹{fits.reduce((m, x) => Math.min(m, x.p, lowest(x.g.prices)), 1e9).toLocaleString('en-IN')}.</>} Change the budget at the top or <Link className="link" href="/contact">ask us</Link>.</p>}
      {inside.length > more && <p className="mt-12 text-center"><button type="button" className={chip} onClick={() => setMore(more + 48)}>Show {Math.min(48, inside.length - more)} more</button></p>}
      {over > 0 && inside.length > 0 && <p className="mt-10 text-soft">{over} more {over === 1 ? 'thing is' : 'things are'} above your budget.</p>}
    </>
  );
}
