import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { priceRange } from '@/components/price-range';
import { JsonLd } from '@/components/json-ld';
import { DrawerPicture } from '@/components/drawer-picture';
import { Shop } from '@/components/shop';
import { Closing, Crumbs, Faq, Split } from '@/components/ui';
import { MARKS } from '@/lib/brand';
import { brief, drawers, shop } from '@/lib/data';
import { inr, smallest } from '@/lib/price';
import { faqLd, listLd, meta } from '@/lib/seo';

type Props = { params: Promise<{ category: string }> };
export const generateStaticParams = async () => (await drawers()).map(d => ({ category: d.slug }));
const get = async (slug: string) => { const all = await drawers(), i = all.findIndex(d => d.slug === slug), s = await shop(); return i < 0 ? null : { c: all[i], prev: all[(i + all.length - 1) % all.length], next: all[(i + 1) % all.length], list: s.products.filter(p => p.category === slug) }; };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = await get((await params).category); if (!x) return {}; const { c, list } = x, n = c.name.toLowerCase();
  return meta(`/corporate-gifts/${c.slug}`, `${c.name} with your logo, bulk prices`, `${list.length} ${n} for corporate gifting in India${list.length ? `, from ${inr(c.from)} each` : ''}. Your logo on every piece, prices shown for your quantity, delivered across India.`);
}
export default async function Page({ params }: Props) {
  const x = await get((await params).category); if (!x) notFound(); const { c, prev, next, list } = x, [lo, hi] = list.length ? priceRange(list) : [0, 0], marks = [...new Set(list.flatMap(p => p.marks))], own = list.filter(p => p.range === 'original').length;
  const qa = list.length ? [[`What is the lowest price for ${c.name.toLowerCase()}?`, `${inr(lo)} each before GST at the largest quantity. The most detailed piece here is ${inr(hi)} at its smallest quantity.`], ['What is the smallest order?', `${Math.min(...list.map(p => smallest(p.prices)))} pieces for some of them. Each product page shows its own number.`], ['How will our logo be put on?', marks.slice(0, 4).map(m => `${m[0].toUpperCase() + m.slice(1)}: ${MARKS[m]}`).join(' ')]] : [];
  return (
    <>
      <Crumbs trail={[['All gifts', '/gifts'], [c.name]]} /><JsonLd data={[listLd(c.name, list.map(p => [p.name, `/gifts/${p.slug}`])), ...(qa.length ? [faqLd(qa)] : [])]} />
      <section className="wrap grid items-center gap-x-14 gap-y-5 pb-[clamp(28px,4vw,56px)] md:grid-cols-[1.1fr_1fr]"><div><h1>{c.name}</h1><p className="mt-4 max-w-[46ch] text-lead">{c.line}{list.length > 0 && ` From ${inr(lo)} to ${inr(hi)}.`}{own > 0 && ` ${own === 1 ? 'One is' : `${own} are`} made only by us.`}</p></div><DrawerPicture slug={c.slug} image={c.image || list[0]?.images[0] || ''} name={c.name} /></section>
      <section className="wrap pb-band">{list.length ? <Shop gifts={list.map(brief)} /> : <p className="max-w-[56ch] text-lead">We are filling this drawer. <Link className="link" href="/contact">Tell us what you need</Link> and we will find it.</p>}</section>
      {qa.length > 0 && <section className="bg-mist"><div className="wrap py-band"><Split top><h2>Before you order</h2><Faq items={qa} /></Split></div></section>}
      <nav aria-label="Next drawers" className="on-dark bg-cocoa"><div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-4 py-10 font-display text-h3 tracking-tight"><Link href={`/corporate-gifts/${prev.slug}`} className="marker hover:text-ink">{prev.name}</Link><Link href={`/corporate-gifts/${next.slug}`} className="marker hover:text-ink">{next.name}</Link></div></nav>
      <Closing />
    </>
  );
}
