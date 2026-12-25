import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DOOR } from '@/lib/store/admin-path';
import { NewsBar } from '../ui';
export const metadata: Metadata = { title: { default: 'Packing room', template: '%s | Packing room' }, robots: { index: false, follow: false }, openGraph: null, twitter: null };
/** Without the mark of the proxy the page does not exist. */
export default async function Layout({ children }: { children: ReactNode }) { if ((await headers()).get(DOOR) !== '1') notFound(); return <div className="min-h-dvh text-[.9375rem] leading-normal"><NewsBar>{children}</NewsBar></div>; }
