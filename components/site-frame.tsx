import type { ReactNode } from 'react';
import { drawers, shop } from '@/lib/data';
import { Footer } from './footer';
import { Header } from './header';
import { QuoteDrawer } from './quote-drawer';
import { ShopProvider } from './shop-context';
/** Header, footer and the shared shop data around every public page. */
export async function SiteFrame({ children }: { children: ReactNode }) {
  const { settings } = await shop(), d = await drawers();
  return (
    <ShopProvider value={{ settings, drawers: d }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:bg-ink focus:px-4.5 focus:py-3 focus:text-white">Skip to the page</a>
      <Header /><main id="main">{children}</main><Footer settings={settings} drawers={d} /><QuoteDrawer />
    </ShopProvider>
  );
}
