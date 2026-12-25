'use client';
import Link from 'next/link';
import { useState } from 'react';
import { signOutAction } from './actions';
import { button } from './look';

export const PAGES = [['', 'Today'], ['products', 'Products'], ['categories', 'Categories'], ['boxes', 'Boxes'], ['import', 'Import'], ['briefs', 'Enquiries'], ['settings', 'Settings']] as const;
export type PageName = (typeof PAGES)[number][0];
export function Nav({ base, at, fresh, name, user }: { base: string; at: PageName; fresh: number; name: string; user: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 bg-shell"><div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center gap-x-6 px-4 md:px-7">
      <Link href={base} className="font-display text-[1.1875rem] font-semibold tracking-[-.03em] no-underline">{name}</Link>
      <button type="button" aria-expanded={open} aria-controls="pages" onClick={() => setOpen(!open)} className={`${button('line', true)} ml-auto lg:hidden`}>{open ? 'Close' : 'Menu'}{!open && fresh > 0 && <span className="rounded-sm bg-marigold px-1.5">{fresh}</span>}</button>
      <div id="pages" className={`${open ? 'grid' : 'hidden'} w-full gap-3 pb-4 lg:flex lg:w-auto lg:flex-1 lg:items-center lg:justify-between lg:pb-0`}>
        <nav aria-label="Admin pages" className="grid grid-cols-2 gap-1 lg:flex">{PAGES.map(([p, n]) => <Link key={p} href={p ? `${base}/${p}` : base} aria-current={at === p ? 'page' : undefined} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 no-underline duration-100 hover:bg-mist aria-[current]:bg-marigold aria-[current]:font-medium lg:min-h-9">{n}{p === 'briefs' && fresh > 0 && <span className="rounded-sm bg-ink px-1.5 text-[.8125rem] text-white">{fresh}<span className="sr-only"> new</span></span>}</Link>)}</nav>
        <div className="flex items-center gap-1 max-lg:border-t max-lg:border-edge max-lg:pt-3"><a href="/" target="_blank" className={button('quiet', true)}>See the site</a><form action={signOutAction}><button className={button('quiet', true)} title={`Signed in as ${user}`}>Sign out</button></form></div>
      </div>
    </div></header>
  );
}
