'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { ALL_STAGES, offerTotal, refOf, SHIP, studioName, type Stage } from '@/lib/journey';
import { inr } from '@/lib/price';
import type { Brief } from '@/lib/store/types';
import { briefChangeAction, deleteBriefAction } from './actions';
import { button } from './look';
import { when } from './time';
import { Area, Button, Dialog, Empty, first, input, Text, useSay } from './ui';

const link = (b: Brief) => `${location.origin}/track#${b.id}.${b.key}`;
const day = (s: string) => (s ? new Date(`${s}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '');
/** what this enquiry may be worth: the quote if there is one, else their own ceiling */
const worth = (b: Brief) => (b.offer ? offerTotal(b.offer) : (b.wish?.people ?? 0) * (b.wish?.budget ?? 0));
const waiting = (b: Brief) => b.thread?.at(-1)?.from === 'client';

export function Briefs({ list, start }: { list: Brief[]; start: string }) {
  const [only, setOnly] = useState<Stage | ''>(''), [open, setOpen] = useState(start), shown = list.filter(b => !only || b.status === only);
  const router = useRouter();
  // the sender may write or approve while this page is open
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 45000); return () => clearInterval(t); }, [router]);
  if (!list.length) return <Empty title="No enquiries yet"><p>When someone sends the quote form it lands here. You move it through the stages and the sender sees each step on their own page.</p></Empty>;
  const stages = ALL_STAGES.map(s => ({ s, of: list.filter(b => b.status === s) }));
  return (
    <>
      <div role="group" aria-label="Show one stage" className="mb-5 grid grid-cols-3 gap-1 sm:grid-cols-5 xl:grid-cols-9">
        {stages.map(({ s, of }) => <button key={s} type="button" aria-pressed={only === s} onClick={() => setOnly(only === s ? '' : s)} className="grid min-h-16 content-start gap-0.5 rounded-md border border-line bg-paper p-2 text-left hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">
          <span className="text-[.8125rem] leading-tight">{studioName(s)}</span><span className="font-display text-[1.25rem] leading-none tabular-nums">{of.length}</span><span className="text-[.75rem] tabular-nums opacity-75">{of.some(worth) ? inr(of.reduce((n, b) => n + worth(b), 0)) : ''}</span></button>)}
      </div>
      {!shown.length ? <Empty title="Nothing at this stage"><p>Press the stage again to see everything.</p></Empty> : <ul className="border-t border-ink">{shown.map(b => { const on = open === b.id, w = b.wish; return (
        <li key={b.id} className={`border-b border-line ${on ? 'bg-paper' : ''}`}>
          <button type="button" aria-expanded={on} onClick={() => setOpen(on ? '' : b.id)} className="grid w-full items-baseline gap-x-5 gap-y-0.5 px-2 py-3 text-left hover:bg-mist md:grid-cols-[110px_minmax(0,1fr)_220px_110px_120px]">
            <span className="text-[.875rem] text-soft tabular-nums">{b.key ? refOf(b.key) : ''}</span>
            <span className="min-w-0 truncate"><b className="font-medium">{b.company}</b>, {b.name}{waiting(b) && <span className="ml-2 rounded-sm bg-marigold px-1.5 text-[.8125rem]">Waiting for your reply</span>}</span>
            <span className="truncate text-[.875rem] text-soft">{w ? [w.people && `${w.people} people`, w.season, w.by && `by ${day(w.by)}`].filter(Boolean).join(', ') : when(b.at)}</span>
            <span className="text-[.875rem] tabular-nums">{worth(b) ? inr(worth(b)) : ''}</span>
            <span className="text-[.875rem]"><span className={`rounded-sm px-1.5 py-0.5 ${b.status === 'new' ? 'bg-marigold' : 'bg-mist'}`}>{studioName(b.status)}</span></span>
          </button>
          {on && <Detail b={b} />}
        </li>); })}</ul>}
    </>
  );
}

function Detail({ b }: { b: Brief }) {
  const router = useRouter(), say = useSay(), [busy, go] = useTransition(), [gone, setGone] = useState(false), [text, setText] = useState(''), w = b.wish, o = b.offer;
  const [q, setQ] = useState({ each: String(o?.each ?? ''), people: String(o?.people ?? w?.people ?? ''), extras: String(o?.extras ?? 0), validTill: o?.validTill ?? '', arriveBy: o?.arriveBy ?? w?.by ?? '', note: o?.note ?? '' });
  const set = (k: keyof typeof q) => (v: string) => setQ(x => ({ ...x, [k]: v }));
  const change = (c: Parameters<typeof briefChangeAction>[1], done: string, after?: () => void) => go(async () => { const r = await briefChangeAction(b.id, c); if (r.ok) { say(done); after?.(); router.refresh(); } else say(first(r.problems), true); });
  const total = (+q.each || 0) * (+q.people || 0) + (+q.extras || 0);
  const mail = () => `mailto:${b.email}?subject=${encodeURIComponent(`Your gift enquiry${b.key ? ` ${refOf(b.key)}` : ''}`)}&body=${encodeURIComponent(`Hello ${b.name.split(' ')[0]},\n\n\n\nFollow your enquiry here:\n${link(b)}`)}`;
  return (
    <div className="grid gap-x-8 gap-y-7 px-2 pt-2 pb-7 lg:grid-cols-2">
      <div className="grid content-start gap-5">
        <p className="break-words"><a className="link" href={`mailto:${b.email}`}>{b.email}</a>{b.phone && <>, <a className="link" href={`tel:${b.phone.replace(/[^+\d]/g, '')}`}>{b.phone}</a></>}<br /><span className="text-soft">Sent {when(b.at)}{b.copy === 'failed' ? '. The email copy failed.' : ''}</span></p>
        {w && <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-1.5 text-[.9375rem]">{[['Occasion', w.season || 'Not said'], ['People', w.people], ['Ceiling each', w.budget ? inr(w.budget) : ''], ['Needed by', day(w.by)], ['Delivery', SHIP.find(x => x[0] === w.ship)?.[1]], ['Cloth', w.cloth], ['Logo', w.logo ? 'Yes' : 'No'], ['Names on each', w.names ? 'Yes, ask for the list' : 'No'], ['Card message', w.card]].filter(x => x[1]).map(([k, v]) => <div key={String(k)} className="contents"><dt className="text-soft">{k}</dt><dd className="break-words whitespace-pre-line">{v}</dd></div>)}</dl>}
        {b.note && <div><h3 className="mb-1 text-[.9375rem]">What they wrote</h3><p className="max-w-[70ch] break-words whitespace-pre-line">{b.note}</p></div>}
        {b.summary && <div><h3 className="mb-1 text-[.9375rem]">Their list</h3><p className="break-words whitespace-pre-line">{b.summary}</p></div>}
        <div className="grid gap-2"><h3 className="text-[.9375rem]">Messages on their page</h3>
          {(b.thread ?? []).map((m, i) => <p key={i} className={`max-w-[90%] rounded-md px-3 py-2 text-[.9375rem] whitespace-pre-line ${m.from === 'studio' ? 'justify-self-end bg-shell' : 'bg-mist'}`}>{m.text}<span className="block text-[.75rem] text-soft">{m.from === 'studio' ? 'You' : b.name}, {when(m.at)}</span></p>)}
          <Area label="Write to them" value={text} set={setText} rows={2} maxLength={2000} />
          <Button kind="solid" small disabled={busy || !text.trim()} className="justify-self-start" onClick={() => change({ say: text }, 'Message added to their page.', () => setText(''))}>Send to their page</Button></div>
      </div>
      <div className="grid content-start gap-5">
        <form className="grid gap-3 rounded-lg border border-line bg-paper p-4" onSubmit={e => { e.preventDefault(); change({ offer: q }, `Quote sent. ${b.company} can read and approve it.`); }}>
          <h3 className="text-[1.0625rem]">{o ? 'Change the quote' : 'Write the quote'}</h3>
          <div className="grid grid-cols-3 gap-3"><Text label="Each (₹)" inputMode="decimal" value={q.each} set={set('each')} /><Text label="People" inputMode="numeric" value={q.people} set={set('people')} /><Text label="Setup, delivery" inputMode="decimal" value={q.extras} set={set('extras')} /></div>
          <div className="grid grid-cols-2 gap-3"><Text label="Good until" type="date" value={q.validTill} set={set('validTill')} /><Text label="Arrives by" type="date" value={q.arriveBy} set={set('arriveBy')} /></div>
          <Area label="Note with the quote" value={q.note} set={set('note')} rows={3} maxLength={2000} />
          <p className="text-[.9375rem]">Total before GST <b className="font-display text-[1.25rem] font-medium tabular-nums">{inr(total)}</b>{w?.budget && +q.each > w.budget ? <span className="ml-2 text-clay">Above their ceiling of {inr(w.budget)}</span> : null}</p>
          <button type="submit" disabled={busy} className={button('solid')}>{o ? 'Send the new quote' : 'Send the quote'}</button>
        </form>
        <label className="grid gap-1.5 text-[.875rem] font-medium">Stage
          <select className={input} value={b.status} disabled={busy} onChange={e => change({ status: e.target.value as Stage }, `Moved to ${studioName(e.target.value as Stage).toLowerCase()}.`)}>{ALL_STAGES.map(s => <option key={s} value={s}>{studioName(s)}</option>)}</select></label>
        <div className="flex flex-wrap gap-2">
          {b.key && <Button small onClick={() => navigator.clipboard.writeText(link(b)).then(() => say('Their private link is copied.'), () => say(link(b)))}>Copy their link</Button>}
          {b.key && <button type="button" className={button('line', true)} onClick={() => { location.href = mail(); }}>Email them the link</button>}
          <Button small kind="danger" onClick={() => setGone(true)}>Delete</Button></div>
      </div>
      {gone && <Dialog title={`Delete the enquiry from ${b.company}?`} close={() => setGone(false)}><p>The message, the contact details and their tracking page are removed for good.</p><div className="mt-5 flex gap-2"><Button kind="danger" disabled={busy} onClick={() => go(async () => { const r = await deleteBriefAction(b.id); setGone(false); if (!r.ok) say(first(r.problems), true); else router.refresh(); })}>Delete for good</Button><Button onClick={() => setGone(false)}>Keep it</Button></div></Dialog>}
    </div>
  );
}
