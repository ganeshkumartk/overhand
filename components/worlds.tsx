'use client';
import { useState } from 'react';
import type { Drawer } from '@/lib/data';
import { grouped } from '@/lib/worlds';
import { Cabinet } from './cabinet';

/** The cabinet, one chest at a time. */
export function Worlds({ drawers, className = '' }: { drawers: Drawer[]; className?: string }) {
  const chests = grouped(drawers), [at, setAt] = useState(chests[0]?.slug ?? ''), now = chests.find(c => c.slug === at) ?? chests[0];
  if (!now) return null;
  return (
    <div className={className}>
      <div className="wrap pb-4"><div role="tablist" aria-label="Chests" className="flex gap-2 overflow-x-auto pb-1">{chests.map(c => <button key={c.slug} type="button" role="tab" aria-selected={c.slug === now.slug} onClick={() => setAt(c.slug)} className="min-h-11 shrink-0 cursor-pointer rounded-md border border-ink/35 px-4 font-display transition-colors hover:border-ink aria-selected:border-ink aria-selected:bg-ink aria-selected:text-white">{c.name}</button>)}</div>
        <p key={now.slug} className="mt-2 animate-arrive text-soft">{now.line} {now.items.length} drawers.</p></div>
      <div key={now.slug} role="tabpanel" className="page-in [&_nav]:pb-[clamp(56px,6vw,110px)]"><Cabinet drawers={now.items} start={[1]} /></div>
    </div>
  );
}
