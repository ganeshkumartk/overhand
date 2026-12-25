import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalogue } from '@/lib/store';
import { Frame } from '../frame';
import { enter } from '../guard';
import { ProductsTable } from '../products-table';
import { button } from '../look';
import { Title } from '../ui';
export const metadata: Metadata = { title: 'Products' };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await enter(), q = await searchParams, c = await getCatalogue(), one = (k: string) => (typeof q[k] === 'string' ? q[k] as string : ''), used: Record<string, string> = {};
  c.boxes.forEach(b => b.items.forEach(i => { used[i] ??= b.name; }));
  return <Frame who={who} at="products"><Title side={<><Link href={`${who.base}/products/new`} className={button('solid')}>Add a product</Link><Link href={`${who.base}/import`} className={button()}>Import or export</Link></>}>Products</Title>
    <ProductsTable base={who.base} used={used} start={{ category: one('category'), missing: one('missing'), state: one('state'), find: one('find') }} categories={c.categories.map(x => [x.slug, x.name])} products={c.products.map(({ slug, name, category, range, prices, images, active, tags }) => ({ slug, name, category, range, prices, images: images.slice(0, 1), active, tags }))} /></Frame>;
}
