'use client';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { dark, daysTo, hex, niceDay, orderBy, today, upcoming, type Season } from '@/lib/seasons';

/** today's date, taken from the visitor's clock once the page is running so a built page does not go stale */
export const useToday = () => useSyncExternalStore(() => () => {}, today, () => '');
export function due(s: Season, now: string) {
  if (!now) return `Confirm by ${niceDay(orderBy(s.date), false)}`;
  const n = daysTo(orderBy(s.date), now);
  return n < 0 ? 'Short notice, ask what can still make it' : n === 0 ? 'Confirm today' : n <= 45 ? `${n} days left to confirm` : `Confirm by ${niceDay(orderBy(s.date), false)}`;
}
/** A season drawn as a tied box: its colour, its band and its date. */
export function SeasonBox({ s, now }: { s: Season; now: string }) {
  return (
    <Link href={`/seasons/${s.slug}`} className="group/s relative flex aspect-4/5 w-full flex-col justify-between overflow-hidden rounded-md p-5 no-underline" style={{ background: hex(s), color: dark(s) ? '#fff' : '#1f1612' }}>
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,#ffffff24,transparent_50%,#00000030)]" />
      <span className="relative text-small">{niceDay(s.date)}{s.approx && ', about'}</span>
      <span aria-hidden className="absolute inset-x-0 top-[34%] h-px bg-current opacity-45" />
      <svg viewBox="0 0 90 44" aria-hidden className="absolute top-[34%] left-1/2 w-22 -translate-x-1/2 -translate-y-1/2 transition-[scale,rotate] duration-[1200ms] ease-slow group-hover/s:scale-110 group-hover/s:-rotate-6"><path d="M2 22c24 2 30-16 46-15s14 24-3 25-18-18 1-22 24 14 42 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
      <span className="relative grid gap-1.5"><span className="font-display text-h3 leading-tight font-medium">{s.name}</span><span className="text-small leading-snug">{s.line}</span><span className="mt-2 border-t border-current/30 pt-2 text-small font-medium">{due(s, now)}</span></span>
    </Link>
  );
}
/** the year ahead, the next season first, pulled along like a row of parcels */
export function SeasonRow() {
  const now = useToday(), list = upcoming(now || undefined);
  return <ul className="flex snap-x snap-mandatory gap-wall overflow-x-auto pb-4 [scrollbar-width:thin]">{list.map(s => <li key={s.slug} className="w-[min(68vw,250px)] shrink-0 snap-start"><SeasonBox s={s} now={now} /></li>)}</ul>;
}
