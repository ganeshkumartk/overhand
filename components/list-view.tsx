'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useIndex, type Entry } from '@/lib/index-client';
import { dropLine, setQty, useList, type Line } from '@/lib/list';
import { boxAt, inr, makeDays, plan, priceAt, sayDate, setupFee, smallest } from '@/lib/price';
import { RULES } from '@/lib/site';
import { BriefForm } from './brief-form';
import { Stepper } from './buy';
import { Photo } from './photo';
import { useShop } from './shop-context';
import { ButtonLink, Rows, Split } from './ui';

export function ListView() {
  const { settings: s } = useShop(), all = useList(), { all: index, bad } = useIndex(all.length > 0), [homes, setHomes] = useState(false), [by, setBy] = useState(''), [kind, setKind] = useState<'staff' | 'clients'>('staff');
  if (all.length && !index) return <section className="wrap min-h-[50vh] pb-band"><h1>Your list</h1><p className="mt-5 text-lead">{bad ? 'The prices could not load. Please check the connection and reload.' : 'Fetching today\'s prices'}</p></section>;
  const known = (l: Line) => l.items.map(x => index!.find(g => g.slug === x)).filter((g): g is Entry => !!g), lines = all.filter(l => known(l).length === l.items.length);
  if (!lines.length) return <section className="wrap pb-band"><h1>Your list</h1><p className="mt-5 mb-7 text-lead">Nothing here yet. Add anything and it turns into an estimate with prices and dates.</p><div className="flex flex-wrap gap-3"><ButtonLink href="/finder">Help me choose</ButtonLink><ButtonLink kind="line" href="/gifts">See all gifts</ButtonLink></div></section>;
  const rows = lines.map(l => { const g = known(l), per = g.reduce((n, x) => n + priceAt(x.prices, l.qty), 0) + (l.boxed ? boxAt(s, l.qty) : 0); return { l, g, per, sum: per * l.qty, min: l.boxed ? 10 : smallest(g[0].prices), days: l.boxed ? 15 : g[0].days }; });
  const parcels = Math.max(...rows.map(r => r.l.qty)), goods = rows.reduce((n, r) => n + r.sum, 0), delivery = homes ? s.shipHome * parcels : s.shipOffice * rows.reduce((n, r) => n + (r.l.boxed ? r.l.qty : r.l.qty / 4), 0), setup = setupFee(s, parcels), sum = goods + delivery + setup, person = rows.reduce((n, r) => n + r.per, 0);
  const slow = rows.reduce((a, r) => (makeDays(r.days, r.l.qty) > makeDays(a.days, a.l.qty) ? r : a)), want = by ? new Date(`${by}T00:00`) : undefined, p = plan(s, slow.days, slow.l.qty, want), late = want && p.start.getTime() < Date.now() - 864e5;
  const summary = [...rows.map(r => `${r.l.qty} x ${r.l.name}${r.l.note ? ` (${r.l.note})` : ''}${r.l.boxed ? `: ${r.g.map(x => x.name).join(', ')}` : ''} at ${inr(r.per)} = ${inr(r.sum)}`), `Delivery ${homes ? 'to homes' : 'to one office'}: about ${inr(delivery)}`, setup && `Preparing the mark: ${inr(setup)}`, `Estimate before GST: ${inr(sum)}`, want && `To arrive by ${sayDate(want)}`].filter(Boolean).join('\n');
  return (
    <>
      <section className="wrap pb-band"><h1>Your list</h1><div className="mt-8 grid items-start gap-x-[clamp(28px,4vw,72px)] gap-y-12 lg:grid-cols-[1.35fr_1fr]">
        <ul className="border-t border-line">{rows.map(({ l, g, per, sum, min }) => (
          <li key={l.id} className="grid grid-cols-[96px_1fr] gap-x-5 gap-y-4 border-b border-line py-5 sm:grid-cols-[132px_1fr_auto]">
            <Link href={l.href}><Photo name={g[g.length - 1].image} alt="" sizes="132px" frame="aspect-square rounded-sm" /></Link>
            <div><h2 className="text-h3"><Link href={l.href} className="decoration-marigold decoration-2 hover:underline">{l.name}</Link></h2>{l.boxed && <p className="mt-1 text-soft">{g.map(x => x.name).join(', ')}</p>}{l.note && <p className="mt-1 text-soft">{l.note}</p>}<p className="mt-1 tabular-nums">{inr(per)} {l.boxed ? 'a box' : 'each'}</p><button type="button" className="link mt-1 min-h-11 cursor-pointer text-small" onClick={() => dropLine(l.id)}>Remove<span className="sr-only"> {l.name}</span></button></div>
            <div className="flex items-end justify-between gap-5 max-sm:col-span-2 sm:flex-col"><Stepper id={`q-${l.id}`} min={min} value={l.qty} onChange={n => setQty(l.id, n)} /><span className="font-display text-h3 font-medium tabular-nums">{inr(sum)}</span></div>
          </li>))}</ul>
        <aside className="rounded-lg bg-mist p-[clamp(20px,2.4vw,36px)] lg:sticky lg:top-24">
          <h2 className="text-h3">Estimate</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5"><span className="text-[.95rem] text-soft">Send to</span><select className="field field-select" value={homes ? 'h' : 'o'} onChange={e => setHomes(e.target.value === 'h')}><option value="o">One office</option><option value="h">Each home</option></select></label><label className="grid gap-1.5"><span className="text-[.95rem] text-soft">Arrive by</span><input type="date" className="field" value={by} onChange={e => setBy(e.target.value)} /></label></div>
          <Rows className="mt-5" rows={[['Gifts', inr(goods)], [homes ? `Delivery to ${parcels.toLocaleString('en-IN')} homes` : 'Delivery to one office', inr(delivery)], ['Preparing your mark', setup ? inr(setup) : `Free from ${s.setupFree}`]]} />
          <p className="mt-4 font-display text-[2.6rem]/tight font-medium tracking-[-.05em] tabular-nums">{inr(sum)}</p><p className="text-soft">before GST. The final quote comes in writing.</p>
          <div className="mt-5 border-t border-line pt-4">{late ? <p><strong className="font-medium">That date is tight.</strong> For these we would have started by {sayDate(p.start)}. Send the list and we will say what can still make it.</p> : <p>{want ? <>To arrive by {sayDate(want)}, ask for the sample by <strong className="font-medium">{sayDate(p.start)}</strong> and approve it by <strong className="font-medium">{sayDate(p.approve)}</strong>.</> : <>If you start today the sample is ready by {sayDate(p.approve)} and everything could arrive by <strong className="font-medium">{sayDate(p.arrive)}</strong>.</>} {rows.length > 1 && `${slow.l.name} takes the longest.`}</p>}</div>
          <div className="mt-4 border-t border-line pt-4"><label className="flex items-center gap-2"><span className="text-soft">These are for</span><select className="blank" value={kind} onChange={e => setKind(e.target.value as 'staff')}><option value="staff">employees</option><option value="clients">clients</option></select></label>
            <p className="mt-2 text-small">{kind === 'staff'
              ? person > RULES.employeeLimit ? `${inr(person)} a person is above the ${inr(RULES.employeeLimit)} yearly limit for tax-free gifts to one employee. Check with your accountant.` : `Everything here comes to ${inr(person)} a person before GST. Gifts to one employee are not taxed up to ${inr(RULES.employeeLimit)} in a tax year.`
              : person > RULES.clientLimit ? `Above ${inr(RULES.clientLimit)} a year to one contact, 10% TDS usually applies. Check with your accountant.` : `Keep the total to one business contact under ${inr(RULES.clientLimit)} in a year and TDS usually does not apply.`} <Link href="/guides/gift-tax-guide-india" className="link">How this works</Link></p></div>
        </aside></div></section>
      <section className="bg-mist"><div className="wrap py-band"><Split top><div><h2>Ask for a quote</h2><p className="mt-3.5 text-lead">We reply within one working day with a written quote, the GST and a date for your sample. Your list goes with it.</p></div><BriefForm note="Anything we should know" summary={summary} /></Split></div></section>
    </>
  );
}
