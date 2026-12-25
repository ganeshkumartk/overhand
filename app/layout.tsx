import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SITE } from '@/lib/site';
import './globals.css';

// font options have to be written out in full for the compiler
const fam = localFont({ src: [{ path: './type/familjen-grotesk.woff2' }], weight: '400 700', variable: '--font-fam', display: 'swap', declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+2000-206F, U+2190-22FF' }], adjustFontFallback: 'Arial' });
const famX = localFont({ src: [{ path: './type/familjen-grotesk-ext.woff2' }], weight: '400 700', variable: '--font-fam-x', display: 'swap', preload: false, declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA, U+20A0-20C0' }], adjustFontFallback: false });
const han = localFont({ src: [{ path: './type/hanken-grotesk.woff2' }], weight: '100 900', variable: '--font-han', display: 'swap', declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+2000-206F, U+2190-22FF' }], adjustFontFallback: 'Arial' });
const hanX = localFont({ src: [{ path: './type/hanken-grotesk-ext.woff2' }], weight: '100 900', variable: '--font-han-x', display: 'swap', preload: false, declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA, U+20A0-20C0' }], adjustFontFallback: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.domain),
  title: { default: `Corporate gifts in India, from everyday to handmade | ${SITE.name}`, template: `%s | ${SITE.name}` },
  applicationName: SITE.name,
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: '#c3d6da', colorScheme: 'light' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en-IN" className={`${fam.variable} ${famX.variable} ${han.variable} ${hanX.variable}`}><body>{children}</body></html>;
}
