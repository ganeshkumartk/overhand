import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalogue, getTimes } from '@/lib/store';
import { CRAFTS } from '@/lib/brand';
import { Frame } from '../frame';
import { enter } from '../guard';
import { ProductForm } from '../product-form';
import { button } from '../look';
import { Empty } from '../ui';
export const metadata: Metadata = { title: 'Product' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const who = await enter(), { slug } = await params, [c, times] = await Promise.all([getCatalogue(), getTimes('product')]), p = c.products.find(x => x.slug === slug);
  return <Frame who={who} at="products">{p ? <ProductForm key={slug} base={who.base} categories={c.categories.map(x => [x.slug, x.name])} crafts={Object.entries(CRAFTS).map(([k, v]) => [k, v.name])} was={slug} product={p} seen={times[slug]} box={c.boxes.find(b => b.items.includes(slug))?.name} shown={p.active && !!c.categories.find(x => x.slug === p.category)?.active} />
    : <Empty title="There is no product at this address"><p>It may have been deleted, or its address name was changed.</p><p className="mt-4"><Link className={button()} href={`${who.base}/products`}>All products</Link></p></Empty>}</Frame>;
}
