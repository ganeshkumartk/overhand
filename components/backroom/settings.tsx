'use client';
import { useState, useTransition } from 'react';
import type { Settings } from '@/lib/store/types';
import type { Problem } from '@/lib/store/validate';
import { changePasswordAction, refreshAction, saveSettingsAction } from './actions';
import { Button, first, Problems, Section, Text, useLeaveWarning, useSay } from './ui';

const CONTACT: [keyof Settings, string, string?][] = [['name', 'Company name'], ['email', 'Email', 'Also used where visitors send a brief by hand.'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp', 'With the country code. Leave it empty to hide it.'], ['city', 'City'], ['hours', 'Opening hours']];
const MONEY: [keyof Settings, string, string?][] = [['boxPrice', 'Packed box', 'The box, lining and card, for one box at 25.'], ['setup', 'Setup', 'Once for each order, for preparing the logo.'], ['setupFree', 'Free setup from', 'Number of pieces.'], ['shipHome', 'Delivery to a home', 'For each parcel.'], ['shipOffice', 'Delivery to one office', 'For each box.']];
const DAYS: [keyof Settings, string, string?][] = [['sampleDays', 'Days for a sample'], ['transitDays', 'Days for delivery']];
export function SettingsForm({ settings, user }: { settings: Settings; user: string }) {
  const say = useSay(), start = Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, String(v)])), [v, setV] = useState<Record<string, string>>(start), [kept, setKept] = useState(JSON.stringify(start)), [bad, setBad] = useState<Problem[]>([]), [busy, go] = useTransition(), dirty = JSON.stringify(v) !== kept; useLeaveWarning(dirty);
  const fields = (l: typeof CONTACT, number = false) => l.map(([k, label, hint]) => <Text key={k} label={label} hint={hint} value={v[k] ?? ''} error={bad.find(b => b.field === k)?.message} inputMode={number ? 'decimal' : undefined} set={x => setV({ ...v, [k]: x })} />);
  return (
    <><form noValidate onSubmit={e => { e.preventDefault(); go(async () => { const r = await saveSettingsAction(v); if (!r.ok) return setBad(r.problems); setBad([]); setKept(JSON.stringify(v)); say('The settings are saved and on the site.'); }); }}>
      <Problems list={bad} /><Section title="Contact" hint="Shown in the footer, on the contact page and under every form."><div className="grid gap-4 md:grid-cols-2">{fields(CONTACT)}</div></Section>
      <Section title="Prices" hint="In rupees before GST. Every estimate on the site uses these."><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{fields(MONEY, true)}</div></Section>
      <Section title="Time" hint="Working days. They are added to the days of the product."><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{fields(DAYS, true)}</div></Section>
      <div className="mb-8 lg:pl-[232px]"><Button kind="solid" type="submit" disabled={busy || !dirty}>{busy ? 'Saving' : 'Save the settings'}</Button></div></form>
      <Password user={user} /><Section title="Public pages" hint="They refresh by themselves after every change here. Use this after you put a backup back or start a new copy of the site."><div><Button disabled={busy} onClick={() => go(async () => { const r = await refreshAction(); if (r.ok) say('Every public page will be made again on its next visit.'); else say(first(r.problems), true); })}>Refresh the public pages</Button></div></Section></>
  );
}
function Password({ user }: { user: string }) {
  const say = useSay(), [now, setNow] = useState(''), [next, setNext] = useState(''), [again, setAgain] = useState(''), [bad, setBad] = useState<Problem[]>([]), [busy, go] = useTransition(), err = (f: string) => bad.find(b => b.field === f)?.message;
  return <Section title="Password" hint={`For ${user}. Every other browser that is signed in will be signed out.`}><form noValidate className="grid max-w-[420px] gap-4" onSubmit={e => { e.preventDefault(); if (next !== again) return setBad([{ field: 'again', message: 'The two new passwords are not the same.' }]); go(async () => { const r = await changePasswordAction(now, next); if (!r.ok) return setBad(r.problems); setBad([]); setNow(''); setNext(''); setAgain(''); say('The new password works from now on.'); }); }}>
    <input type="text" name="username" autoComplete="username" value={user} readOnly hidden /><Text label="Password you use now" type="password" autoComplete="current-password" value={now} set={setNow} error={err('now') ?? err('')} /><Text label="New password" type="password" autoComplete="new-password" value={next} set={setNext} error={err('next')} hint="At least 12 letters. Three or four ordinary words are easy to remember." /><Text label="New password again" type="password" autoComplete="new-password" value={again} set={setAgain} error={err('again')} />
    <div><Button type="submit" disabled={busy || !now || !next}>{busy ? 'Saving' : 'Change the password'}</Button></div></form></Section>;
}
