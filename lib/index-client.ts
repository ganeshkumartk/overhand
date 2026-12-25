'use client';
import { useEffect, useState } from 'react';
import { asset } from './asset';
import type { Tiers } from './price';
export interface Entry { slug: string; name: string; category: string; range: 'everyday' | 'original'; prices: Tiers; days: number; image: string; tags: string[]; shelf?: string }
let kept: Promise<Entry[]> | null = null;
const get = () => (kept ??= fetch(asset('/search.json')).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Entry[]>; }).catch(e => { kept = null; throw e; }));
/** Loads the product index once, the first time something asks for it. */
export function useIndex(when = true) {
  const [all, setAll] = useState<Entry[] | null>(null), [bad, setBad] = useState(false);
  useEffect(() => { if (when) get().then(setAll, () => setBad(true)); }, [when]);
  return { all, bad };
}
