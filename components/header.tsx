'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useIndex } from '@/lib/index-client';
import { useList } from '@/lib/list';
import { useNeed } from '@/lib/need';
import { inr, priceAt } from '@/lib/price';
import { SITE } from '@/lib/site';
import { Cabinet } from './cabinet';
import { Knot } from './mark';
import { NeedLine } from './need-line';
import { Photo } from './photo';
import { askForQuote } from './quote-drawer';
import { useShop } from './shop-context';

const OURS = [['/seasons', 'Festive seasons'], ['/originals', 'Originals'], ['/boxes', 'Ready boxes'], ['/studio', '3D studio'], ['/craft', 'Craft']];
const HELP = [['/finder', 'Help me choose'], ['/occasions', 'Occasions'], ['/prices', 'Prices'], ['/startups', 'Small teams'], ['/bulk-orders', 'Bulk orders'], ['/guides', 'Guides'], ['/track', 'Follow my enquiry'], ['/contact', 'Write to us']];

export function Header() {
  const path = usePathname(), n = useList().length, { drawers } = useShop(), { people } = useNeed();
  const [open, setOpen] = useState(false), [find, setFind] = useState(''), box = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null);
  const { all, bad } = useIndex(open);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { const d = box.current; if (!d) return; if (open && !d.open) { d.showModal(); if (matchMedia('(hover: hover)').matches) input.current?.focus(); } if (!open && d.open) d.close(); document.documentElement.style.overflow = open ? 'hidden' : ''; }, [open]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); setOpen(true); } }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, []);
  const hits = useMemo(() => {
    const said = find.toLowerCase().replace(/,/g, ''), cap = said.match(/(?:under|below|less than|up to|within|₹|rs\.?|rupees)\s*(?:₹|rs\.?)?\s*(\d+)|(\d+)\s*(?:rupees|rs)/), top = cap ? +(cap[1] ?? cap[2]) : 0;
    const w = said.replace(cap?.[0] ?? '', ' ').replace(/\b(a|an|the|something|anything|gifts?|for|with|and|or)\b/g, ' ').trim().split(/\s+/).filter(Boolean); if ((!w.length && !top) || !all) return null;
    const cat = new Map(drawers.map(d => [d.slug, d.name.toLowerCase()]));
    return all.map(p => { if (top && priceAt(p.prices, people) > top) return null; const name = p.name.toLowerCase(), rest = `${cat.get(p.category)} ${p.tags.join(' ')} ${p.range}`.toLowerCase(); let s = 0; for (const x of w) { const y = x.replace(/s$/, ''); if (name.includes(y)) s += 3; else if (rest.includes(y)) s += 1; else return null; } return { p, s }; }).filter(x => x !== null).sort((a, b) => b.s - a.s || (top ? priceAt(b.p.prices, people) - priceAt(a.p.prices, people) : priceAt(a.p.prices, people) - priceAt(b.p.prices, people))).slice(0, 12).map(x => x.p);
  }, [find, all, drawers, people]);
  const close = () => setOpen(false), row = 'block py-1.5 text-[1.05rem]';
  return (
    <>
      <header className="top sticky top-0 z-40 bg-page transition-colors">
        <div className="wrap flex min-h-[72px] items-center gap-x-2.5 sm:gap-x-[clamp(14px,2.2vw,34px)]">
          <Link href="/" aria-label={`${SITE.name}, home`} className="mr-auto flex items-center gap-2.5"><Knot className="h-10.5 w-auto" /><span className="font-display text-[1.3rem] sm:text-[1.55rem] font-medium tracking-[-.045em]">{SITE.name}</span></Link>
          <NeedLine id="top" className="font-display text-[1.08rem] tracking-tight max-xl:hidden" />
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="marker ml-auto min-h-11 cursor-pointer px-0.5 max-lg:hidden">Find</button>
          <Link href="/seasons" className="marker py-2.5 max-lg:hidden">Seasons</Link>
          <Link href="/your-list" className="marker py-2.5">List{n > 0 && <b className="ml-1.5 inline-grid h-6 min-w-6 place-items-center rounded-sm bg-ink px-1.5 text-[.85rem] font-medium text-white tabular-nums">{n}</b>}</Link>
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="Open the cabinet" className="group/c flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md bg-cocoa px-3 py-2 font-medium text-white sm:px-4"><svg viewBox="0 0 22 18" aria-hidden className="h-4.5 w-auto"><path fill="#f2b134" className="transition-transform duration-300 ease-slow group-hover/c:translate-y-[3px]" d="M12 0h10v5H12z" /><path fill="currentColor" d="M0 0h10v5H0zM0 6.5h10v5H0zM12 6.5h10v5H12zM0 13h10v5H0zM12 13h10v5H12z" /></svg><span className="max-sm:hidden">Cabinet</span></button>
          <button type="button" onClick={() => askForQuote()} aria-haspopup="dialog" className="min-h-11 shrink-0 cursor-pointer rounded-md border border-ink bg-marigold px-3 font-medium whitespace-nowrap transition-colors hover:bg-[#f7c660] sm:px-4"><span className="max-sm:hidden">Quick </span>Quote</button>
        </div>
        <div className="wrap pb-3 font-display text-[1.02rem] tracking-tight xl:hidden"><NeedLine id="top-m" /></div>
      </header>
      <dialog ref={box} onClose={close} aria-label="The cabinet" className="on-dark m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-[#1b110c] text-[#f4efe9] backdrop:bg-transparent">
        <div className="sticky top-0 z-30 bg-[#1b110c]"><div className="wrap flex min-h-[72px] items-center gap-5">
          <label className="flex flex-1 items-center gap-3"><span className="sr-only">Find a gift</span><input ref={input} type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="Find a mug, a keyboard, something under ₹200" className="h-13 w-full border-b-2 border-edge bg-transparent font-display text-[clamp(1.15rem,2vw,1.6rem)] tracking-tight outline-none [&::-webkit-search-cancel-button]:hidden placeholder:text-[#93816f] focus:border-marigold" /></label>
          <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-md border border-edge px-4 hover:border-white">Close</button></div></div>
        <div className="wrap grid gap-x-9 gap-y-8 pt-6 pb-14 xl:grid-cols-[190px_1fr]">
          <div className="grid grid-cols-2 gap-x-6 self-start xl:order-first xl:grid-cols-1 xl:gap-y-7 max-xl:order-last">
            <div><p className="mb-1 text-soft">Made only by us</p>{OURS.map(([h, t]) => <Link key={h} href={h} onClick={close} className={row}><span className="marker hover:text-ink">{t}</span></Link>)}</div>
            <div><p className="mb-1 text-soft">Help</p>{HELP.map(([h, t]) => <Link key={h} href={h} onClick={close} className={row}><span className="marker hover:text-ink">{t}</span></Link>)}</div></div>
          <div className="min-w-0">
            {find.trim() ? (bad ? <p>The search could not load. Please check the connection and try again.</p> : !hits ? <p className="text-soft">Looking</p> : hits.length ? (
              <ul className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-4 lg:grid-cols-6">{hits.map(p => <li key={p.slug}><Link href={`/gifts/${p.slug}`} onClick={close} className="group block"><Photo name={p.image} alt="" sizes="200px" frame="aspect-square rounded-sm" /><span className="mt-2.5 block leading-snug">{p.name}</span><span className="block text-soft tabular-nums">{inr(priceAt(p.prices, people))} each</span></Link></li>)}</ul>
            ) : <p className="max-w-[52ch] text-lead">Nothing here is called that. <Link href="/contact" onClick={close} className="link">Ask us for it</Link>. If it can be bought or made in India we can usually find it.</p>)
              : <><p className="mb-4 max-lg:hidden"><NeedLine id="cab" className="font-display text-[1.15rem] tracking-tight" /></p><Cabinet drawers={drawers} className="pb-24" /></>}
          </div>
        </div>
      </dialog>
    </>
  );
}
