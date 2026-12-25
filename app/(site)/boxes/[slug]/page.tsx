import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Buy } from '@/components/buy';
import { BoxGrid } from '@/components/cards';
import { JsonLd } from '@/components/json-ld';
import { Photo, firstPicture } from '@/components/photo';
import { PriceTable } from '@/components/price-table';
import { TrayLinks } from '@/components/tray-links';
import { Crumbs, Head, Rows, Split } from '@/components/ui';
import { SHELVES } from '@/lib/brand';
import { shop } from '@/lib/data';
import { OCCASIONS } from '@/lib/occasions';
import { boxAt, inr, priceAt, quote } from '@/lib/price';
import { meta } from '@/lib/seo';
import { SITE } from '@/lib/site';
import { boxView } from '@/lib/view';

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await shop()).boxes.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await shop(), b = s.box((await params).slug); if (!b) return {}; const v = boxView(s, b), at = (q: number) => quote(s.settings, v.pieces, q).per;
  return meta(`/boxes/${b.slug}`, `${b.name}, a corporate gift box from ${inr(at(1000))}`, `${b.line} ${b.items.map(i => s.product(i)!.name).join(', ')}. ${inr(at(25))} a box at 25, before GST.`, { openGraph: { images: [`/img/box-${b.slug}-960.webp`] } });
}
export default async function Page({ params }: Props) {
  const s = await shop(), b = s.box((await params).slug); if (!b) notFound();
  const items = b.items.map(i => s.product(i)!), v = boxView(s, b), at = (x: typeof v, q: number) => quote(s.settings, x.pieces, q).per, occ = OCCASIONS.find(o => o.slug === b.occasion), dist = (x: typeof v) => Math.abs(at(x, 25) - at(v, 25));
  return (
    <>
      <Crumbs trail={[['Ready boxes', '/boxes'], [b.name]]} />
      <JsonLd data={{ '@type': 'Product', name: `${b.name} gift box`, description: `${b.line} ${b.why}`, sku: `OH-BOX-${b.slug}`, brand: { '@type': 'Brand', name: SITE.name }, image: `${SITE.domain}/img/box-${b.slug}-960.webp`, url: `${SITE.domain}/boxes/${b.slug}`, offers: { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: at(v, 1000), highPrice: at(v, 10), offerCount: 7, availability: 'https://schema.org/MadeToOrder' } }} />
      <section className="wrap"><Split wide><Photo name={`box-${b.slug}`} alt={`${b.name} gift box, open`} eager sizes="(max-width:1024px) 100vw, 56vw" frame="aspect-5/4 rounded-md bg-shell" /><div><h1>{b.name}</h1><p className="mt-3.5 text-lead">{b.line}</p><p className="mt-4 mb-7">{b.why}</p><Buy slug={b.slug} name={b.name} pieces={v.pieces} items={b.items} boxed days={15} studio={`/studio?box=${b.items.join('.')}&cloth=${b.cloth}&lining=${b.lining}`} /></div></Split></section>
      <section className="wrap py-band"><Head>What is inside</Head><TrayLinks cells={[items[2], items[1], items[0]].map(g => ({ href: `/gifts/${g.slug}`, img: firstPicture(...g.images), alt: g.name, title: g.name, sub: `${SHELVES[g.shelf!].name}. ${g.life}.`, text: g.blurb }))} /></section>
      <section className="bg-mist"><div className="wrap py-band"><Split top><div><h2>What the price is made of</h2><p className="mt-3.5 mb-4 text-lead">For 25 boxes, before GST.</p><Rows rows={[...items.map(g => [g.name, inr(priceAt(g.prices, 25))] as [string, string]), ['Box, lining, rope and name card', inr(boxAt(s.settings, 25))], [<strong key="k" className="font-medium text-ink">One box</strong>, <strong key="v" className="font-medium">{inr(at(v, 25))}</strong>]]} /></div>
        <div><h2 className="mb-3.5">At other numbers</h2><PriceTable unit="Boxes" pieces={v.pieces} terms={s.settings} days={15} /><p className="mt-3.5 text-small text-soft">Delivery is about {inr(s.settings.shipHome)} for each home address or {inr(s.settings.shipOffice)} a box to one office.</p></div></Split></div></section>
      <section className="wrap py-band"><Split className="mb-9 items-end!"><h2>Others like it</h2>{occ && <p>We made this one for <Link className="link" href={`/occasions/${occ.slug}`}>{occ.name.toLowerCase()}</Link>.</p>}</Split><BoxGrid boxes={s.boxes.filter(x => x !== b).map(x => boxView(s, x)).sort((x, y) => dist(x) - dist(y)).slice(0, 3)} /></section>
    </>
  );
}
