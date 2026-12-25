import type { Metadata } from 'next';
import { getCatalogue } from '@/lib/store';
import { Categories } from '../categories';
import { Frame } from '../frame';
import { enter } from '../guard';
export const metadata: Metadata = { title: 'Categories' };
export default async function Page() {
  const who = await enter(), c = await getCatalogue(), n: Record<string, number> = {}; c.products.forEach(p => { n[p.category] = (n[p.category] ?? 0) + 1; });
  return <Frame who={who} at="categories"><Categories base={who.base} list={c.categories} inside={n} /></Frame>;
}
