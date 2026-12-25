'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { asset } from '@/lib/asset';
import art from '@/lib/cabinet.json';
import type { Drawer } from '@/lib/data';
import { useNeed } from '@/lib/need';
import { inr } from '@/lib/price';

interface Rect { x: number; y: number; w: number; h: number }
const A = art as unknown as { cell?: [number, number]; label?: Rect; openLabel?: Rect; open?: Record<string, Rect>; ends?: number };
const at = (r: Rect) => ({ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` });
const [cw, ch] = A.cell ?? [900, 440];

function Tile({ d, i, open, onOpen, under }: { d: Drawer; i: number; open: boolean; onOpen: () => void; under: boolean }) {
  const pic = d.drawer ? null : A.open?.[d.slug] ? d.slug : A.open?.empty ? 'empty' : null, r = pic ? A.open![pic] : null, label = A.label ?? { x: 0.24, y: 0.2, w: 0.52, h: 0.3 }, away = open && !!r;
  return (
    <Link href={`/corporate-gifts/${d.slug}`} onPointerEnter={e => { if (e.pointerType === 'mouse') onOpen(); }} onFocus={onOpen} aria-label={d.count ? `${d.name}, ${d.count} things from ${inr(d.from)}` : d.name}
      className={`group/tile relative block bg-cocoa bg-cover outline-offset-[-4px] focus-visible:outline-marigold ${open ? 'z-20' : 'z-0'} ${under ? 'brightness-[.62] saturate-[.8]' : ''}`} style={{ aspectRatio: `${cw} / ${ch}`, backgroundImage: A.cell ? `url(${asset(`/cabinet/closed-${(i * 7) % 4 + 1}.webp`)})` : undefined }}>
      {r && <img src={asset(`/cabinet/open-${pic}.webp`)} alt="" loading="lazy" className={`pointer-events-none absolute max-w-none origin-top transition-[opacity,translate,scale] duration-[1100ms] ease-slow ${open ? 'opacity-100' : 'translate-y-[-9%] scale-y-[.86] opacity-0 duration-[900ms]'}`} style={at(r)} />}
      <span className="absolute grid place-items-center text-center text-ink transition-[top,left,width] duration-[1100ms] ease-slow" style={{ ...at(away && A.openLabel ? A.openLabel : label), ...(A.cell ? {} : { background: '#efe7d8' }) }}>
        <span className="block origin-center px-[4%] font-display text-[clamp(.68rem,1cqw,1.05rem)]/[1.08] font-medium tracking-tight" style={{ transform: 'scaleY(.9)' }}>{d.name}{d.count > 0 && <span className="block text-[.86em] font-normal text-[#5b4c3f]">from {inr(d.from)}</span>}</span>
      </span>
    </Link>
  );
}

/**
 * The cabinet: every category is a drawer. Pointing at a drawer pulls it out and shows what is inside.
 * Drawers with nothing inside the visitor's budget stay in shade.
 */
export function Cabinet({ drawers, start = [2], className = '' }: { drawers: Drawer[]; start?: number[]; className?: string }) {
  const [open, setOpen] = useState<number | null>(null), { budget } = useNeed(), nav = useRef<HTMLElement>(null);
  // without a pointer, the drawer in the middle of the screen opens as the page moves
  useEffect(() => {
    if (matchMedia('(hover: hover)').matches) return; let raf = 0;
    const look = () => { raf = 0; const n = nav.current, a = n?.children[0]?.getBoundingClientRect(); if (!n || !a?.width) return; const cols = Math.round(n.clientWidth / a.width), row = Math.floor((innerHeight * 0.46 - a.top) / a.height), rows = Math.ceil(n.children.length / cols); if (row >= 0 && row < rows) setOpen(Math.min(n.children.length - 1, row * cols + (row % cols))); };
    const ask = () => { raf ||= requestAnimationFrame(look); }; addEventListener('scroll', ask, { passive: true, capture: true }); return () => { removeEventListener('scroll', ask, { capture: true }); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className={`@container overflow-x-clip ${className}`} onPointerLeave={e => { if (e.pointerType === 'mouse') setOpen(null); }}>
      {A.cell && <div aria-hidden className="relative h-3.5 border-b border-[#120a06] bg-cocoa" style={{ backgroundImage: `url(${asset('/cabinet/closed-2.webp')})`, backgroundSize: '104% auto', backgroundPosition: '50% 2%' }} />}
      <nav ref={nav} aria-label="Categories" className="grid grid-cols-2 bg-[#1b110c] sm:grid-cols-3 lg:grid-cols-6">
        {drawers.map((d, i) => <Tile key={d.slug} d={d} i={i} open={open === null ? start.includes(i) : open === i} onOpen={() => setOpen(i)} under={budget > 0 && d.from > budget} />)}
        {Array.from({ length: (6 - (drawers.length % 6)) % 6 }, (_, k) => <span key={k} aria-hidden className="bg-cocoa bg-cover" style={{ aspectRatio: `${cw} / ${ch}`, backgroundImage: A.cell ? `url(${asset(`/cabinet/closed-${((k + drawers.length) * 7) % 4 + 1}.webp`)})` : undefined }} />)}
      </nav>
    </div>
  );
}
