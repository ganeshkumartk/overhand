import type { Metadata } from 'next';
import { getCatalogue } from '@/lib/store';
import { CRAFTS } from '@/lib/brand';
import { Frame } from '../frame';
import { enter } from '../guard';
import { ProductForm } from '../product-form';
export const metadata: Metadata = { title: 'New product' };
export default async function Page({ searchParams }: { searchParams: Promise<{ copy?: string | string[] }> }) {
  const who = await enter(), { copy } = await searchParams, c = await getCatalogue(), from = c.products.find(p => p.slug === copy);
  let slug = '', n = 2; if (from) { slug = `${from.slug}-copy`; while (c.products.some(p => p.slug === slug)) slug = `${from.slug}-copy-${n++}`; }
  return <Frame who={who} at="products"><ProductForm base={who.base} categories={c.categories.map(x => [x.slug, x.name])} crafts={Object.entries(CRAFTS).map(([k, v]) => [k, v.name])} was={null} product={from ? { ...from, slug, name: `${from.name} copy`, active: false } : null} /></Frame>;
}
