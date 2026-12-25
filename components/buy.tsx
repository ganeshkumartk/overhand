'use client';
import { useState } from 'react';
import { addLine } from '@/lib/list';
import { setNeed, useNeed } from '@/lib/need';
import { clampQty, inr, makeDays, priceAt, quote, smallest, type Tiers } from '@/lib/price';
import { useShop } from './shop-context';
import { Button, ButtonLink } from './ui';

export function Stepper({ value, min = 1, onChange, label = 'How many', id = 'qty' }: { value: number; min?: number; onChange: (n: number) => void; label?: string; id?: string }) {
  const [text, setText] = useState<string | null>(null), step = value < 50 ? 5 : value < 250 ? 10 : 50, go = (n: number) => { setText(null); onChange(clampQty(n, min)); }, key = 'h-[50px] w-11.5 cursor-pointer text-[1.3rem] leading-none hover:bg-mist';
  return (
    <div className="grid gap-1.5"><label htmlFor={id} className="text-[.95rem] text-soft">{label}</label>
      <div className="inline-flex w-fit items-center rounded-md border border-edge bg-paper"><button type="button" aria-label="Fewer" className={key} onClick={() => go(value - step)}>−</button>
        <input id={id} type="number" inputMode="numeric" min={min} max={50000} value={text ?? value} onChange={e => { setText(e.target.value); if (+e.target.value >= min) onChange(clampQty(+e.target.value, min)); }} onBlur={() => go(+(text ?? value))} className="h-[50px] w-19 bg-transparent text-center tabular-nums" />
        <button type="button" aria-label="More" className={key} onClick={() => go(value + step)}>+</button></div></div>
  );
}
/** Quantity, live price and "add to list" for one product or one packed box. It follows the number of people in the header. */
export function Buy({ slug, name, pieces, items, boxed, colours = [], studio, days }: { slug: string; name: string; pieces: Tiers[]; items: string[]; boxed: boolean; colours?: [string, string][]; studio?: string; days: number }) {
  const { settings } = useShop(), { people } = useNeed(), min = boxed ? 10 : smallest(pieces[0]), q = Math.max(min, people), [colour, setColour] = useState(colours[0]?.[0] ?? ''), [added, setAdded] = useState(0);
  const one = boxed ? quote(settings, pieces, q).per : priceAt(pieces[0], q), done = added === q;
  return (
    <div>
      <div className="flex items-end justify-between gap-4"><Stepper value={q} min={min} onChange={n => setNeed({ people: n })} label={boxed ? 'How many boxes' : 'How many'} />
        <div className="text-right" aria-live="polite"><div className="font-display text-[2.6rem]/none font-medium tracking-[-.05em] tabular-nums">{inr(one)}</div><span className="text-soft">{boxed ? 'a box' : 'each'}, before GST</span></div></div>
      {people < min && <p className="mt-3 text-small">The smallest order for this is {min}.</p>}
      {colours.length > 1 && <div className="mt-5"><p className="mb-2 text-[.95rem] text-soft">Colour: <span className="text-ink">{colour}</span></p><div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-2.5">{colours.map(([n, c]) => <button key={n} type="button" role="radio" aria-checked={colour === n} aria-label={n} title={n} onClick={() => { setColour(n); setAdded(0); }} className="size-10 rounded-full border-3 border-page outline outline-edge aria-checked:outline-3 aria-checked:outline-ink" style={{ background: c }} />)}</div></div>}
      <div className="mt-5 flex flex-wrap gap-3">{done ? <ButtonLink href="/your-list">On your list. See it</ButtonLink> : <Button onClick={() => { addLine({ name, items, boxed, qty: q, href: `/${boxed ? 'boxes' : 'gifts'}/${slug}`, note: colours.length > 1 ? colour : undefined }); setAdded(q); }}>Add to your list</Button>}{studio && <ButtonLink kind="line" href={studio}>{boxed ? 'Personalise in 3D' : 'See it in 3D'}</ButtonLink>}</div>
      <p className="mt-3.5 text-small text-soft">{inr(one * q)} for {q.toLocaleString('en-IN')}. {makeDays(days, q)} working days to make once you approve the sample.</p>
    </div>
  );
}
