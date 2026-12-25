import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BoxGrid, Shelf } from '@/components/cards';
import { JsonLd } from '@/components/json-ld';
import { Three } from '@/components/landing';
import { Photo } from '@/components/photo';
import { ButtonLink, Closing, Crumbs, Faq, Head, Split } from '@/components/ui';
import { shop } from '@/lib/data';
import { OCCASIONS } from '@/lib/occasions';
import { inr, quote } from '@/lib/price';
import { faqLd, meta } from '@/lib/seo';
import { boxView, cards, fromDrawers } from '@/lib/view';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => OCCASIONS.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params, o = OCCASIONS.find(x => x.slug === slug); return o ? meta(`/occasions/${slug}`, o.title, o.desc, { openGraph: { images: [`/img/${o.img}-960.webp`] } }) : {}; }
export default async function Page({ params }: Props) {
  const { slug } = await params, o = OCCASIONS.find(x => x.slug === slug), s = await shop(); if (!o) notFound();
  const boxes = o.boxes.map(s.box).filter(b => b !== undefined), b = boxes[0], simple = fromDrawers(s, o.everyday, 8), at = (q: number) => quote(s.settings, boxView(s, b).pieces, q).per;
  return (
    <>
      <Crumbs trail={[['Occasions', '/occasions'], [o.name]]} /><JsonLd data={[faqLd(o.faq)]} />
      <section className="wrap"><Split wide><Photo name={o.img} eager sizes="(max-width:1024px) 100vw, 56vw" frame="aspect-5/4 rounded-md" /><div><h1 className="text-[clamp(2.1rem,3.9vw,3.4rem)]">{o.h1}</h1><p className="mt-5 text-lead">{o.body[0]}</p><p className="mt-4">{o.body[1]}</p><p className="mt-4"><strong className="font-medium">When to order.</strong> {o.when}</p></div></Split></section>
      {simple.length > 0 && <section className="wrap pt-band"><Head lead="Everyday things with your logo, for any number of people.">Simple and good</Head><Shelf gifts={simple} /></section>}
      {b && <section className="wrap py-band"><Head>{boxes.length > 1 ? 'Boxes made only by us' : 'The box made only by us'}</Head>{boxes.length > 1 ? <BoxGrid boxes={boxes.map(x => boxView(s, x))} /> : <Split wide><Photo name={`box-${b.slug}`} alt={`${b.name} gift box`} sizes="(max-width:1024px) 100vw, 56vw" frame="aspect-5/4 rounded-md bg-shell" /><div><h3 className="text-[2rem]">{b.name}</h3><p className="mt-2.5 text-lead">{b.line}</p><p className="mt-4">{b.why}</p><p className="mt-4 mb-6 tabular-nums">{inr(at(25))} a box at 25, {inr(at(250))} at 250.</p><div className="flex flex-wrap gap-3"><ButtonLink href={`/boxes/${b.slug}`}>See the box</ButtonLink><ButtonLink kind="line" href={`/studio?box=${b.items.join('.')}&cloth=${b.cloth}&lining=${b.lining}`}>Personalise in 3D</ButtonLink></div></div></Split>}</section>}
      <Three items={o.tips as [string, string][]} />
      <section className="wrap py-band"><Head>Originals that suit it</Head><Shelf gifts={cards(s, [...new Set(o.gifts)])} /></section>
      <section className="wrap pb-band"><Split top><h2>People also ask</h2><Faq items={o.faq} /></Split></section><Closing />
    </>
  );
}
