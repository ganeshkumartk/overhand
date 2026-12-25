'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { WHO } from '@/lib/brand';
import type { Card } from '@/lib/data';
import { addLine } from '@/lib/list';
import { floor, pick, type Avoid, type Piece, type Trio } from '@/lib/pick';
import { clampQty, inr, plan, priceAt, sayDate, smallest, totalDays } from '@/lib/price';
import { setNeed } from '@/lib/need';
import type { Who } from '@/lib/store/types';
import { Shelf } from './cards';
import { useShop } from './shop-context';
import { PackedBox } from './packed-box';
import { Button, ButtonLink } from './ui';

interface Answers { who?: Who; q?: number; money?: number; by?: string; avoid?: Avoid[] }
const NOTE: Record<Who, string> = { joiners: 'A desk with nothing on it yet', team: 'One box that suits everybody', clients: 'People who get many gifts', board: 'People who can buy anything', diwali: 'The week everyone sends a box', leaving: 'Something that goes home with them', event: 'It has to fit in cabin baggage' };
const COUNT: [string, number, string][] = [['About 10', 10, 'A founding team'], ['25 or so', 25, ''], ['Around 50', 50, ''], ['Around 100', 100, 'No setup charge from here'], ['250', 250, ''], ['500 or more', 500, 'We plan the dates with you']];
const AVOID: [Avoid, string, string][] = [['food', 'Food', 'Diets, allergies or long travel'], ['leather', 'Leather and silk', 'For people who avoid animal materials'], ['faith', 'Lamps and incense', 'When beliefs differ in the team'], ['scent', 'Anything scented', 'Shared offices and allergies']];
const BUDGETS = [100, 200, 350, 500, 1000, 2500, 4500, 9000], DAYS = 15;
const WHY: Record<string, (g: Piece) => string> = { finish: g => `${g.name} gets the box opened and shared today. ${g.life} is about how long it lasts.`, use: g => `${g.name} is for most days. ${g.blurb}`, keep: g => `${g.name} is what stays. ${g.blurb}` };

const Option = ({ on, onClick, children, note }: { on?: boolean; onClick: () => void; children: ReactNode; note?: string }) => (
  <button type="button" role="radio" aria-checked={!!on} onClick={onClick} className="flex w-full items-baseline justify-between gap-5 border-b border-[#8fa9ae] px-1 py-3.5 text-left font-display text-[clamp(1.12rem,1.7vw,1.4rem)]/tight transition-[padding,color] hover:pl-4 aria-checked:pl-4">{children}{note && <small className="text-right font-sans text-[.95rem]/snug text-[#46514f] max-sm:hidden">{note}</small>}</button>
);

/** what everyday goods suit each kind of person */
const SUITS: Record<Who, string[]> = { joiners: ['mugs', 'notebooks', 'bottles', 'desk', 'bags', 'mice', 'keyboards', 'plants', 'tshirts', 'pens'], team: ['mugs', 'bottles', 'snacks', 'chocolates', 'lunch', 'umbrellas', 'audio', 'chargers', 'plants', 'coffee-tea'], clients: ['pens', 'notebooks', 'coffee-tea', 'chocolates', 'calendars', 'travel', 'chargers', 'candles', 'desk'], board: ['pens', 'notebooks', 'travel', 'awards', 'audio', 'bags', 'desk'], diwali: ['snacks', 'chocolates', 'candles', 'coffee-tea', 'lunch', 'plants', 'bottles'], leaving: ['travel', 'audio', 'pens', 'bags', 'plants', 'mugs', 'awards'], event: ['bags', 'notebooks', 'pens', 'caps', 'tshirts', 'keychains', 'bottles', 'umbrellas', 'cables'] };

export function Finder({ originals, everyday }: { originals: Card[]; everyday: Card[] }) {
  const { settings } = useShop();
  const [step, setStep] = useState(0), [a, setA] = useState<Answers>({}), title = useRef<HTMLHeadingElement>(null), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } title.current?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);
  const q = a.q ?? 40, who = a.who ?? 'clients', money = a.money ?? WHO.find(w => w.id === who)!.budget;
  const found = useMemo(() => pick(settings, originals, who, money, q, 3, a.avoid), [settings, originals, who, money, q, a.avoid]);
  const simple = useMemo(() => { const ban = (g: Card) => (a.avoid?.includes('food') && ['snacks', 'chocolates', 'coffee-tea'].includes(g.category)) || (a.avoid?.includes('scent') && g.category === 'candles') || (a.avoid?.includes('leather') && /leather/i.test(g.name)), rank = SUITS[who], ok = everyday.filter(g => rank.includes(g.category) && smallest(g.prices) <= q && !ban(g)).map(g => ({ g, p: priceAt(g.prices, q) })).filter(x => x.p <= money && x.p >= money * .3).sort((x, y) => rank.indexOf(x.g.category) - rank.indexOf(y.g.category) || y.p - x.p), seen = new Set<string>(), out: Card[] = []; for (const x of ok) if (!seen.has(x.g.category)) { seen.add(x.g.category); out.push(x.g); } for (const x of ok) if (!out.includes(x.g)) out.push(x.g); return out.slice(0, 8); }, [everyday, who, money, q, a.avoid]);
  const spare = useMemo<Trio | undefined>(() => pick(settings, originals, who, 1e6, q, 1, a.avoid)[0] ?? pick(settings, originals, who, 1e6, q, 1)[0], [settings, originals, who, q, a.avoid]);
  const set = (p: Answers) => { setA({ ...a, ...p }); setStep(step + 1); };
  const soon = a.by && Date.parse(a.by) < plan(settings, DAYS, q).arrive.getTime();
  const H = ({ children }: { children: ReactNode }) => <h2 ref={title} tabIndex={-1} className="mb-6 outline-none">{children}</h2>;
  const steps = [
    <><H>Who is it for?</H><div role="radiogroup" aria-label="Who will open the box" className="border-t border-[#8fa9ae]">{WHO.map(w => <Option key={w.id} on={a.who === w.id} note={NOTE[w.id]} onClick={() => set({ who: w.id })}>{w.say[0].toUpperCase() + w.say.slice(1)}</Option>)}</div></>,
    <><H>How many people?</H><div role="radiogroup" aria-label="How many people" className="border-t border-[#8fa9ae]">{COUNT.map(([n, v, t]) => <Option key={v} on={a.q === v} note={t} onClick={() => { setNeed({ people: v }); set({ q: v }); }}>{n}</Option>)}</div>
      <form className="mt-5 flex items-end gap-3" onSubmit={e => { e.preventDefault(); const v = +new FormData(e.currentTarget).get('n')!; if (v) { setNeed({ people: clampQty(v) }); set({ q: clampQty(v) }); } }}><label className="grid gap-1.5"><span className="text-[.95rem] text-[#46514f]">Or the exact number</span><input name="n" type="number" min={10} max={20000} inputMode="numeric" className="field w-40" /></label><Button type="submit" kind="line">Use this</Button></form></>,
    <><H>What feels right for each person?</H><div role="radiogroup" aria-label="Budget for each person" className="border-t border-[#8fa9ae]">{BUDGETS.map((b, i) => <Option key={b} on={a.money === b} note={['A pen, a keychain, something sweet', 'A mug or a notebook', 'A good bottle', 'Something they use every day', 'Electronics and bags', 'Our smallest handmade box', 'One serious piece and two more', 'For very few people'][i]} onClick={() => set({ money: b })}>Around {inr(b)}</Option>)}</div></>,
    <><H>When should it reach them?</H><p className="mb-5 max-w-[52ch]">For {q} boxes the usual plan takes {totalDays(settings, DAYS, q)} working days, so {sayDate(plan(settings, DAYS, q).arrive)} is comfortable.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); set({ by: String(new FormData(e.currentTarget).get('d')) || undefined }); }}><label className="grid gap-1.5"><span className="text-[.95rem] text-[#46514f]">Arrive by</span><input name="d" type="date" defaultValue={a.by} className="field w-56" /></label><Button type="submit">Next</Button><Button kind="line" onClick={() => set({ by: undefined })}>No fixed date</Button></form></>,
    <><H>Anything to leave out?</H><p className="mb-5 max-w-[52ch]">Tick what applies. If you do not know the people well, leaving these out is the safe choice.</p><div className="border-t border-[#8fa9ae]">{AVOID.map(([k, n, t]) => { const on = !!a.avoid?.includes(k); return (
      <label key={k} className="flex cursor-pointer items-center gap-4 border-b border-[#8fa9ae] py-3.5"><input type="checkbox" checked={on} onChange={() => setA({ ...a, avoid: on ? a.avoid!.filter(x => x !== k) : [...(a.avoid ?? []), k] })} className="size-5.5 accent-ink" /><span className="font-display text-[clamp(1.12rem,1.7vw,1.4rem)]/tight">{n}</span><small className="ml-auto text-right text-[.95rem]/snug text-[#46514f] max-sm:hidden">{t}</small></label>); })}</div><Button className="mt-6" onClick={() => setStep(5)}>Show me the boxes</Button></>,
  ];
  if (step === 5) {
    const list = found, name = WHO.find(w => w.id === who)!.say, least = list.length ? undefined : floor(settings, originals, who, q, a.avoid);
    return (
      <section className="wrap pt-10 pb-band">
        <div className="max-w-3xl"><h1 ref={title} tabIndex={-1} className="outline-none">For {name}, around {inr(money)} each</h1>
          <p className="mt-4 text-lead">{list.length ? `Handmade boxes first, then simpler things. Prices are for ${q} people, before GST and delivery.` : least ? `At this budget everyday things do the job better than a thin box. Our handmade boxes for them start at about ${inr(least)}.` : `With those exclusions, everyday things are the better fit here.`}{list.length > 0 && list[0].per < money * .7 && ' The first box costs less than you planned, because we would rather not fill it to reach a number.'}</p>
          {soon && <p className="mt-3">Your date is tight for {q} boxes. {sayDate(plan(settings, DAYS, q).arrive)} is the comfortable one. Write to us and we will tell you honestly which pieces can make it.</p>}
          <button type="button" className="link mt-4 min-h-11" onClick={() => setStep(0)}>Change my answers</button></div>
        <div className="mt-10 grid gap-y-16">{list.map((t, i) => (
          <article key={t.items.map(x => x.slug).join()} className="grid items-center gap-x-[clamp(24px,4vw,64px)] gap-y-6 lg:grid-cols-[1.35fr_1fr]">
            <div className="overflow-hidden rounded-md bg-shell"><PackedBox items={t.items} eager={!i} className="w-[150%] -translate-x-1/3" /></div>
            <div><h2 className="text-[clamp(1.5rem,2.4vw,2.1rem)]">{t.items[2].name} with {t.items[1].name.toLowerCase()} and {t.items[0].name.toLowerCase()}</h2>
              <ul className="mt-5 border-t border-line">{t.items.map(g => <li key={g.slug} className="border-b border-line py-3"><Link className="font-medium decoration-marigold decoration-2 hover:underline" href={`/gifts/${g.slug}`}>{g.name}</Link><span className="block text-soft">{WHY[g.shelf!](g)}</span></li>)}</ul>
              <p className="mt-4 mb-5"><span className="font-display text-[2rem]/tight tabular-nums">{inr(t.per)}</span> <span className="text-soft">a box, {inr(t.per * q)} for {q}</span></p>
              <div className="flex flex-wrap gap-3"><AddTrio t={t} q={q} /><ButtonLink kind="line" href={`/studio?box=${t.items.map(x => x.slug).join('.')}`}>Personalise in 3D</ButtonLink></div></div>
          </article>))}</div>
        {simple.length > 0 ? <div className={list.length ? 'mt-20' : ''}><h2 className="mb-8">{list.length ? 'Or keep it simple' : 'What we would give'}</h2><Shelf gifts={simple} /></div> : !list.length && <p className="mt-6"><ButtonLink href="/gifts">See everything inside this budget</ButtonLink></p>}
      </section>
    );
  }
  const said = WHO.find(w => w.id === a.who)?.say;
  return (
    <section data-ground className="relative isolate overflow-hidden bg-shell">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden max-lg:hidden">{spare && <PackedBox items={spare.items} eager className="absolute top-1/2 right-0 w-[max(100%,calc((100svh-74px)*1.6))] -translate-y-1/2" />}</div>
      <div className="wrap min-h-[calc(100svh-74px)] py-[clamp(26px,5vh,64px)]"><div className="lg:w-[46%] lg:max-w-[620px]">
        <h1 className="sr-only">Find the right corporate gift</h1>
        <p className="mb-[clamp(18px,4vh,40px)] min-h-[3em] font-display text-[1.18rem]/normal text-[#46514f]" aria-live="polite">{step === 0 ? 'Five short questions. You can change any answer later.' : <>You need {a.q && <b className="font-medium text-ink">{a.q} </b>}gifts for <b className="font-medium text-ink">{said}</b>{a.money && <>, about <b className="font-medium text-ink">{inr(a.money)}</b> each</>}{a.by && <>, by <b className="font-medium text-ink">{sayDate(new Date(`${a.by}T00:00`))}</b></>}.</>}</p>
        <div key={step} className="animate-rise">{steps[step]}</div>
        {step > 0 && <button type="button" className="link mt-6 min-h-11" onClick={() => setStep(step - 1)}>Back</button>}
      </div></div>
    </section>
  );
}
function AddTrio({ t, q }: { t: Trio; q: number }) {
  const [done, setDone] = useState(false), ids = t.items.map(i => i.slug);
  return done ? <ButtonLink href="/your-list">Added. See your list</ButtonLink> : <Button onClick={() => { addLine({ name: `Your box with ${t.items[2].name.toLowerCase()}`, items: ids, boxed: true, qty: q, href: `/studio?box=${ids.join('.')}` }); setDone(true); }}>Add to your list</Button>;
}
