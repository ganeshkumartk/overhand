'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { demoNext, DEMO, follow, useMine } from '@/lib/enquiry';
import { offerTotal, SHIP, stageAt, STAGES, type Track } from '@/lib/journey';
import { inr } from '@/lib/price';
import { niceDay } from '@/lib/seasons';
import { BoxPreview } from './box-preview';
import { QuoteButton } from './quote-button';
import { Button } from './ui';

const when = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const readHash = () => { const [id, key] = location.hash.slice(1).split('.'); return id && key ? { id, key } : null; };

/** The sender's page: a rope with one knot for each step, the box as they chose it, the quote and a way to answer. */
export function Tracker() {
  const mine = useMine(), [at, setAt] = useState<{ id: string; key: string } | null>(null), [t, setT] = useState<Track | 'none' | null>(null), [say, setSay] = useState(''), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => { const look = () => { setT(null); setAt(readHash()); }; look(); addEventListener('hashchange', look); return () => removeEventListener('hashchange', look); }, []);
  const use = at ?? (mine[0] ? { id: mine[0].id, key: mine[0].key } : null), id = use?.id ?? '', key = use?.key ?? '';
  const load = useCallback(async () => { if (!id) return; const r = await follow(id, key); setFailed(r === null); if (r) setT(r); }, [id, key]);
  useEffect(() => { void load(); const tick = setInterval(() => { if (!document.hidden) void load(); }, 30000); return () => clearInterval(tick); }, [load]);
  const act = async (a: { say?: string; approve?: boolean }) => { setBusy(true); const r = await follow(id, key, a); setBusy(false); setFailed(r === null); if (r && r !== 'none') { setT(r); if (a.say) setSay(''); } };

  if (!use) return <div className="grid justify-items-start gap-4"><h1>Nothing to follow yet</h1><p className="max-w-[52ch] text-lead">When you send an enquiry from this browser it shows up here. If we sent you a link, open that link.</p><QuoteButton /></div>;
  if (t === 'none') return <div className="grid justify-items-start gap-4"><h1>This link does not match an enquiry</h1><p className="max-w-[52ch] text-lead">Check that the whole link was copied, or write to us with your reference.</p><Link className="link" href="/contact">Write to us</Link></div>;
  if (!t) return <p role="status" className="text-lead text-soft">{failed ? 'Your enquiry could not be loaded. Check the connection and reload.' : 'Opening your enquiry'}</p>;
  const now = Math.max(0, stageAt(t.status)), w = t.wish, o = t.offer, closed = t.status === 'closed';
  return (
    <div className="grid animate-arrive gap-x-[clamp(28px,5vw,80px)] gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="grid content-start gap-5">
        <h1>{closed ? 'This enquiry is closed' : STAGES[now].client}</h1>
        <p className="text-lead">{closed ? 'Write to us below if you want to open it again.' : STAGES[now].tells}</p>
        <p className="text-soft">{t.ref} for {t.company}, sent {when(t.at)}</p>
        {w && <BoxPreview cloth={w.cloth} company={t.company} card={w.card} names={w.names} logo={w.logo} open={t.status === 'delivered'} />}
        {w && <p className="text-soft">{w.people} people, up to {inr(w.budget)} each{w.season ? `, ${w.season}` : ''}. {SHIP.find(s => s[0] === w.ship)?.[1]}{w.by ? `, by ${niceDay(w.by)}` : ''}.</p>}
      </div>
      <div className="grid content-start gap-10">
        {o && !closed && (
          <section aria-labelledby="q" className="rounded-md border border-ink bg-paper p-5 sm:p-7">
            <h2 id="q" className="text-h3">Your quote</h2>
            <p className="mt-4 font-display text-figure font-medium tabular-nums">{inr(offerTotal(o))}</p>
            <p className="mt-2">{o.people} gifts at {inr(o.each)} each{o.extras ? `, plus ${inr(o.extras)} for setup and delivery` : ''}. GST is extra.</p>
            <p className="mt-1 text-soft">{[o.validTill && `Good until ${niceDay(o.validTill)}`, o.arriveBy && `arrives by ${niceDay(o.arriveBy)}`].filter(Boolean).join(', ')}</p>
            {o.note && <p className="mt-4 whitespace-pre-line">{o.note}</p>}
            {t.status === 'quoted' ? <Button className="mt-5 w-full" disabled={busy} onClick={() => act({ approve: true })}>Approve this quote</Button> : now >= stageAt('approved') && <p className="mt-5 font-medium">Approved on {when(t.moved.approved ?? o.at)}</p>}
          </section>
        )}
        <ol aria-label="Progress" className="m-0 list-none p-0">{STAGES.map((s, i) => {
          const done = !closed && i <= now, here = !closed && i === now;
          return (
            <li key={s.id} aria-current={here ? 'step' : undefined} className="relative grid grid-cols-[44px_1fr] gap-3 pb-6 last:pb-0">
              {i < STAGES.length - 1 && <span aria-hidden className="absolute top-7 bottom-0 left-[21px] w-0.5 bg-line"><span className={`block w-full bg-cocoa transition-[height] duration-[1400ms] ease-slow ${!closed && i < now ? 'h-full' : 'h-0'}`} style={{ transitionDelay: `${i * 160}ms` }} /></span>}
              <svg viewBox="0 0 44 30" aria-hidden className="relative h-7.5 w-11"><circle cx="22" cy="15" r={done ? 11 : 6} className={`transition-all duration-[900ms] ${here ? 'fill-marigold stroke-ink' : done ? 'fill-cocoa stroke-cocoa' : 'fill-page stroke-edge'}`} strokeWidth="2" />{done && <path d="M15 18c3-9 12-11 13-5s-8 8-11 3" fill="none" stroke={here ? '#1f1612' : '#f6f8f7'} strokeWidth="2.2" strokeLinecap="round" className="knot-draw" style={{ animationDelay: `${i * 160 + 200}ms` }} />}</svg>
              <div className="pt-0.5"><p className={`font-display font-medium ${done ? '' : 'text-soft'}`}>{s.client}</p>{t.moved[s.id] && done && <p className="text-small text-soft">{when(t.moved[s.id]!)}</p>}</div>
            </li>
          );
        })}</ol>
        <section aria-labelledby="m" className="grid gap-3 border-t border-line pt-6">
          <h2 id="m" className="text-h3">Talk to the person handling it</h2>
          {t.thread.map((m, i) => <div key={i} className={`max-w-[88%] rounded-md px-4 py-3 ${m.from === 'client' ? 'justify-self-end bg-shell' : 'justify-self-start bg-mist'}`}><p className="whitespace-pre-line">{m.text}</p><p className="mt-1 text-small text-soft">{m.from === 'client' ? 'You' : 'Studio'}, {when(m.at)}</p></div>)}
          <form className="grid gap-3" onSubmit={e => { e.preventDefault(); if (say.trim()) void act({ say }); }}>
            <label className="grid gap-1.5"><span className="text-small text-soft">{t.status === 'quoted' ? 'Want something changed? Say what.' : 'Your message'}</span><textarea rows={3} maxLength={2000} value={say} onChange={e => setSay(e.target.value)} className="field" /></label>
            <Button type="submit" kind="line" disabled={busy || !say.trim()}>Send message</Button>
            {failed && <p role="alert" className="text-clay">That did not go through. Please try again.</p>}
          </form>
        </section>
        {DEMO && <section className="rounded-md border border-dashed border-edge p-5"><p>Demonstration only. On the live site the studio moves this from the admin desk.</p><Button kind="line" className="mt-3" disabled={t.status === 'delivered'} onClick={() => { const n = demoNext(t.id); if (n) setT(n); }}>Play the studio: next step</Button></section>}
        {mine.length > 1 && <nav aria-label="Your other enquiries" className="flex flex-wrap gap-2">{mine.map(m => <a key={m.id} href={`#${m.id}.${m.key}`} aria-current={m.id === id ? 'true' : undefined} className="inline-flex min-h-11 items-center rounded-md border border-edge px-4 no-underline aria-[current]:border-ink aria-[current]:bg-ink aria-[current]:text-white">{m.ref}</a>)}</nav>}
      </div>
    </div>
  );
}
