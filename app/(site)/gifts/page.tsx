import { JsonLd } from '@/components/json-ld';
import { Shop } from '@/components/shop';
import { Closing, Crumbs, Head } from '@/components/ui';
import { brief, drawers, shop } from '@/lib/data';
import { listLd, meta } from '@/lib/seo';
export async function generateMetadata() { const s = await shop(); return meta('/gifts', 'All corporate gifts, with prices', `${s.products.length} corporate gifts with prices for your quantity. Everyday goods with your logo and handmade originals, delivered across India.`); }
export default async function Page() {
  const s = await shop(), d = await drawers();
  return <><Crumbs trail={[['All gifts']]} /><JsonLd data={[listLd('Corporate gifts', d.map(c => [c.name, `/corporate-gifts/${c.slug}`]))]} />
    <section className="wrap pt-2.5 pb-band"><Head as="h1" lead="Prices are for one piece at the number of people set at the top of the page, before GST.">{s.products.length} things worth giving</Head><Shop gifts={s.products.map(brief)} ranges /><p className="mt-11 text-small text-soft">The pictures show the kind of piece. We photograph your own sample before you approve it.</p></section><Closing /></>;
}
