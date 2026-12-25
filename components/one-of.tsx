'use client';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

const watch = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };

/** Only for the static copy: several gifts share one file, and the name after the # says which one to show. */
export function OneOf({ pages }: { pages: { slug: string; title: string; page: ReactNode }[] }) {
  const want = useSyncExternalStore(watch, () => location.hash.slice(1), () => null);
  const now = want === null ? undefined : pages.find(p => p.slug === want) ?? pages[0];
  useEffect(() => { if (!now) return; scrollTo(0, 0); const t = setTimeout(() => { document.title = now.title; }, 60); return () => clearTimeout(t); }, [now]);
  return <div key={now?.slug} className="min-h-screen">{now?.page}</div>;
}
