'use client';
import Link from 'next/link';
import { useId, useRef, useState, type ReactNode } from 'react';
import { DEMO, send, type Mine } from '@/lib/enquiry';
import { CLOTHS, SHIP, type Wish } from '@/lib/journey';
import { useList } from '@/lib/list';
import { useNeed } from '@/lib/need';
import { inr } from '@/lib/price';
import { niceDay, today, upcoming } from '@/lib/seasons';
import { BoxPreview } from './box-preview';
import { useShop } from './shop-context';
import { Button, chip } from './ui';

const PEOPLE = [10, 25, 50, 100, 250, 500, 1000], PER = [150, 350, 750, 1500, 3000, 6000];
const Group = ({ title, children }: { title: string; children: ReactNode }) => <fieldset className="grid gap-3 border-t border-line pt-5 pb-1"><legend className="float-left mb-1 w-full font-display text-h4 font-medium">{title}</legend>{children}</fieldset>;

/** The whole enquiry on one page: occasion, number, money, date, the personal touches and who is asking. */
export function QuoteForm({ season = '', onTrack }: { season?: string; onTrack?: () => void }) {
  const { settings } = useShop(), list = useList(), need = useNeed(), id = useId();
  const seasons = upcoming().slice(0, 6), form = useRef<HTMLFormElement>(null);
  const [w, setW] = useState<Wish>({ season, people: need.people || 50, budget: need.budget || 750, by: '', ship: 'office', cloth: 'Cocoa', logo: true, names: false, card: '' });
  const [company, setCompany] = useState(''), [bad, setBad] = useState<Record<string, string>>({}), [state, setState] = useState<'write' | 'busy' | 'copy'>('write'), [done, setDone] = useState<Mine | 'kept' | null>(null), [text, setText] = useState('');
  const set = <K extends keyof Wish>(k: K, v: Wish[K]) => setW(x => ({ ...x, [k]: v }));
  const summary = list.map(l => `${l.name} x ${l.qty}`).join('\n');
  async function submit() {
    const v = Object.fromEntries(new FormData(form.current!)) as Record<string, string>, e: Record<string, string> = {};
    if (!v.name.trim()) e.name = 'Please add your name.'; if (!company.trim()) e.company = 'Please add your company.'; if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Please check the email address.';
    setBad(e); const first = Object.keys(e)[0]; if (first) { form.current!.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus(); return; }
    setText([`${v.name}, ${company}`, v.email, v.phone, '', `${w.people} people, up to ${inr(w.budget)} each${w.season ? `, ${w.season}` : ''}${w.by ? `, needed by ${niceDay(w.by)}` : ''}`, v.note, summary].filter(x => x !== undefined).join('\n'));
    setState('busy');
    const r = await send({ name: v.name, company, email: v.email, phone: v.phone, note: v.note, summary, website: v.website, wish: w });
    if (r) setDone(r); else setState('copy');
  }
  if (done) return (
    <div role="status" className="grid animate-arrive gap-4">
      <BoxPreview cloth={w.cloth} company={w.logo ? company : ''} card={w.card} names={w.names} logo={w.logo} />
      <h3>Tied and on its way to us</h3>
      {done === 'kept' ? <p>We have your enquiry. You will hear from a person within one working day.</p> : <>
        <p>Your reference is <b className="font-medium tabular-nums">{done.ref}</b>. Watch it move from our desk to yours, read the quote and reply, all on one page.</p>
        <Link href={`/track#${done.id}.${done.key}`} onClick={onTrack} className="inline-flex min-h-[54px] items-center justify-center rounded-md bg-ink px-6 font-medium text-white no-underline hover:bg-cocoa">Follow my enquiry</Link>
        <p className="text-small text-soft">{DEMO ? 'This preview has no server, so the enquiry stays on this device and nothing is sent.' : 'This browser remembers the link. Keep it private: anyone who has it can read your enquiry.'}</p></>}
    </div>
  );
  if (state === 'copy') return (
    <div role="status" className="grid gap-3"><h3>This could not be sent</h3><p>Nothing has reached us yet. Copy the text below and email it to <a className="link" href={`mailto:${settings.email}?subject=Gift%20enquiry&body=${encodeURIComponent(text)}`}>{settings.email}</a>.</p>
      <pre className="max-h-72 overflow-auto rounded-md border border-line bg-paper p-4 font-sans text-small whitespace-pre-wrap">{text}</pre><Button onClick={() => setState('write')}>Back to the form</Button></div>
  );
  const pick = (on: boolean) => ({ type: 'button' as const, role: 'radio', 'aria-checked': on, className: chip });
  const input = (k: string, label: string, type: string, auto: string, must = true) => (
    <label className="grid content-start gap-1.5"><span className="text-small text-soft">{label}</span>
      <input name={k} type={type} autoComplete={auto} required={must} {...(k === 'company' && { value: company, onChange: e => setCompany(e.target.value) })} aria-invalid={!!bad[k]} aria-describedby={bad[k] ? `${id}-${k}` : undefined} className="field" />
      {bad[k] && <span id={`${id}-${k}`} className="text-small text-clay">{bad[k]}</span>}</label>
  );
  return (
    <form ref={form} noValidate className="grid gap-6" onSubmit={e => { e.preventDefault(); void submit(); }}>
      <Group title="What is it for?">
        <div role="radiogroup" aria-label="Occasion" className="flex flex-wrap gap-2">{['', ...seasons.map(s => s.name), 'New joiners', 'Work anniversary', 'Client thank you', 'Event'].map(s => <button key={s} {...pick(w.season === s)} onClick={() => set('season', s)}>{s || 'Not sure yet'}</button>)}</div>
      </Group>
      <Group title="How many, and how much each?">
        <div role="radiogroup" aria-label="Number of people" className="flex flex-wrap gap-2">{PEOPLE.map(n => <button key={n} {...pick(w.people === n)} onClick={() => set('people', n)}>{n.toLocaleString('en-IN')}</button>)}</div>
        <label className="grid gap-1.5"><span className="text-small text-soft">Exact number of people</span><input type="number" inputMode="numeric" min={1} max={50000} value={w.people || ''} onChange={e => set('people', Math.min(50000, Math.max(0, Math.round(+e.target.value))))} className="field" /></label>
        <div role="radiogroup" aria-label="Budget for one person" className="flex flex-wrap gap-2">{PER.map(n => <button key={n} {...pick(w.budget === n)} onClick={() => set('budget', n)}>up to {inr(n)}</button>)}</div>
        <p aria-live="polite" className="text-lead">{w.people ? <>About <b key={w.people * w.budget} className="inline-block animate-rise font-display font-medium tabular-nums">{inr(w.people * w.budget)}</b> before GST.</> : 'Add the number of people.'}</p>
        <label className="grid gap-1.5"><span className="text-small text-soft">Needed by (leave empty if you are not sure)</span><input type="date" min={today()} value={w.by} onChange={e => set('by', e.target.value)} className="field" /></label>
      </Group>
      <Group title="Make it yours">
        <BoxPreview cloth={w.cloth} company={company} card={w.card} names={w.names} logo={w.logo} />
        <div role="radiogroup" aria-label="Cloth colour" className="flex flex-wrap gap-2">{CLOTHS.map(([n, hex]) => <button key={n} type="button" role="radio" aria-checked={w.cloth === n} aria-label={n} title={n} onClick={() => set('cloth', n)} className={`size-11 rounded-full border-2 transition-[border-color,scale] ${w.cloth === n ? 'scale-110 border-ink' : 'border-transparent'}`} style={{ background: hex, boxShadow: 'inset 0 0 0 2px var(--color-page)' }} />)}</div>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={w.logo} onChange={e => set('logo', e.target.checked)} className="size-5 accent-ink" />Put our logo on the pieces and the band</label>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={w.names} onChange={e => set('names', e.target.checked)} className="size-5 accent-ink" />Put each person’s name on their gift and card</label>
        <label className="grid gap-1.5"><span className="text-small text-soft">Message on the card</span><textarea rows={3} maxLength={300} value={w.card} onChange={e => set('card', e.target.value)} className="field" placeholder="Thank you for this year." /></label>
        <div role="radiogroup" aria-label="Delivery" className="flex flex-wrap gap-2">{SHIP.map(([k, n]) => <button key={k} {...pick(w.ship === k)} onClick={() => set('ship', k)}>{n}</button>)}</div>
      </Group>
      <Group title="Who should we write to?">
        <div className="grid gap-4 sm:grid-cols-2">{input('name', 'Your name', 'text', 'name')}{input('company', 'Company', 'text', 'organization')}{input('email', 'Work email', 'email', 'email')}{input('phone', 'Phone (if you prefer a call)', 'tel', 'tel', false)}</div>
        <label className="grid gap-1.5"><span className="text-small text-soft">Anything else</span><textarea name="note" rows={3} className="field" /></label>
        {list.length > 0 && <p className="text-small text-soft">The {list.length} {list.length === 1 ? 'thing' : 'things'} on your list will go with it.</p>}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <Button type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Send my enquiry'}</Button>
      </Group>
    </form>
  );
}
