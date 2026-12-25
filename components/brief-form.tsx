'use client';
import { useRef, useState } from 'react';
import { useShop } from './shop-context';
import { Button } from './ui';

const SERVER = process.env.NEXT_PUBLIC_BRIEF_ENDPOINT ?? '/api/brief';
const FIELDS = [['name', 'Your name', 'text', 'name', true], ['company', 'Company', 'text', 'organization', true], ['email', 'Work email', 'email', 'email', true], ['phone', 'Phone (if you prefer a call)', 'tel', 'tel', false]] as const;

/** Sends the brief to the server. If no mailbox is connected yet it says so and hands the text back to copy. */
export function BriefForm({ note, summary = '' }: { note: string; summary?: string }) {
  const { settings } = useShop(), form = useRef<HTMLFormElement>(null), [bad, setBad] = useState<Record<string, string>>({}), [state, setState] = useState<'write' | 'busy' | 'sent' | 'copy'>('write'), [text, setText] = useState(''), [copied, setCopied] = useState(false);
  async function send() {
    const v = Object.fromEntries(new FormData(form.current!)) as Record<string, string>, e: Record<string, string> = {};
    if (!v.name.trim()) e.name = 'Please add your name.'; if (!v.company.trim()) e.company = 'Please add your company.'; if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Please check the email address.';
    setBad(e); const first = Object.keys(e)[0]; if (first) { form.current!.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus(); return; }
    const words = [`Name: ${v.name}`, `Company: ${v.company}`, `Email: ${v.email}`, v.phone && `Phone: ${v.phone}`, v.note && `\n${v.note}`, summary && `\n${summary}`].filter(Boolean).join('\n'); setText(words); setState('busy');
    try { const r = await fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, summary }) }); setState(r.ok ? 'sent' : 'copy'); } catch { setState('copy'); }
  }
  if (state === 'sent') return <div role="status"><h3>We have your brief</h3><p className="mt-3 text-lead">You will hear from a person within one working day at the address you gave.</p></div>;
  if (state === 'copy') return (
    <div role="status"><h3>Your brief is ready to send</h3><p className="mt-3">It could not be sent from this page, so nothing has reached us yet. Copy it and email it to <a className="link" href={`mailto:${settings.email}?subject=${encodeURIComponent('Gift brief')}&body=${encodeURIComponent(text)}`}>{settings.email}</a>.</p>
      <pre className="mt-4 max-h-80 overflow-auto rounded-md border border-line bg-paper p-4 font-sans text-[.98rem] whitespace-pre-wrap">{text}</pre><div className="mt-4 flex flex-wrap gap-3"><Button onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>{copied ? 'Copied' : 'Copy the brief'}</Button><Button kind="line" onClick={() => setState('write')}>Change it</Button></div></div>);
  return (
    <form ref={form} noValidate className="grid gap-4.5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void send(); }}>
      {FIELDS.map(([k, n, type, auto, must]) => <label key={k} className="grid content-start gap-1.5"><span className="text-[.95rem] text-soft">{n}</span><input name={k} type={type} autoComplete={auto} required={must} aria-invalid={!!bad[k]} aria-describedby={bad[k] ? `e-${k}` : undefined} className="field" />{bad[k] && <span id={`e-${k}`} className="text-[.95rem] text-clay">{bad[k]}</span>}</label>)}
      <label className="grid gap-1.5 sm:col-span-2"><span className="text-[.95rem] text-soft">{note}</span><textarea name="note" rows={5} className="field" /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <div className="sm:col-span-2"><Button type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Send my brief'}</Button></div>
    </form>
  );
}
