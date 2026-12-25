'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { QuoteForm } from './quote-form';

export const askForQuote = (season = '') => dispatchEvent(new CustomEvent('overhand:quote', { detail: season }));
/** The quick quote, on every page: a sheet that slides in from the side and keeps what was typed while it is closed. */
export function QuoteDrawer() {
  const d = useRef<HTMLDialogElement>(null), path = usePathname(), [ask, setAsk] = useState<{ n: number; season: string } | null>(null);
  useEffect(() => {
    const open = (e: Event) => { const season = String((e as CustomEvent).detail ?? ''); setAsk(a => (!a || season ? { n: (a?.n ?? 0) + 1, season } : a)); requestAnimationFrame(() => { if (d.current && !d.current.open) d.current.showModal(); document.documentElement.style.overflow = 'hidden'; }); };
    addEventListener('overhand:quote', open); return () => removeEventListener('overhand:quote', open);
  }, []);
  useEffect(() => { d.current?.close(); }, [path]);
  return (
    <dialog ref={d} aria-label="Quick quote" onClose={() => { document.documentElement.style.overflow = ''; }} onClick={e => { if (e.target === d.current) d.current!.close(); }} className="sheet-side m-0 ml-auto h-dvh max-h-none w-full max-w-[560px] overflow-y-auto overscroll-contain bg-page text-ink">
      <div className="sticky top-0 z-10 flex min-h-[72px] items-center justify-between gap-4 border-b border-line bg-page px-5 sm:px-8"><h2 className="text-h3">Quick quote</h2><button type="button" onClick={() => d.current!.close()} className="min-h-11 cursor-pointer rounded-md border border-edge px-4 hover:border-ink">Close</button></div>
      <div className="px-5 pt-5 pb-10 sm:px-8">{ask && <QuoteForm key={ask.n} season={ask.season} onTrack={() => d.current!.close()} />}</div>
    </dialog>
  );
}
