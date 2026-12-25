import type { ReactNode } from 'react';
import { getSettings, listBriefs } from '@/lib/store';
import { Nav, type PageName } from './nav';

/** The bar at the top and the page under it. Pages call enter() before they use it. */
export async function Frame({ who, at, children }: { who: { user: string; base: string }; at: PageName; children: ReactNode }) {
  const [s, b] = await Promise.all([getSettings(), listBriefs()]);
  return <><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2.5 focus:text-white">Skip to the page</a><Nav base={who.base} at={at} user={who.user} name={s.name} fresh={b.filter(x => x.status === 'new').length} /><main id="main" className="mx-auto max-w-[1440px] px-4 pt-7 pb-24 md:px-7">{children}</main></>;
}
