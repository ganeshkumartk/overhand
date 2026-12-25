import { BoxGrid } from '@/components/cards';
import { JsonLd } from '@/components/json-ld';
import { Closing, Crumbs, Head } from '@/components/ui';
import { shop } from '@/lib/data';
import { quote } from '@/lib/price';
import { listLd, meta } from '@/lib/seo';
import { boxView } from '@/lib/view';
export const metadata = meta('/boxes', 'Corporate gift boxes, ready to personalise', 'Handmade corporate gift boxes with prices from 10 to 1,000. Each has one thing to finish, one to use and one to keep. Change any piece.');
export default async function Page() {
  const s = await shop(), boxes = s.boxes.map(b => boxView(s, b)).sort((a, b) => quote(s.settings, a.pieces, 25).per - quote(s.settings, b.pieces, 25).per);
  return <><Crumbs trail={[['Ready boxes']]} /><JsonLd data={[listLd('Corporate gift boxes', boxes.map(b => [b.name, `/boxes/${b.slug}`]))]} /><section className="wrap pt-2.5 pb-band"><Head as="h1" lead="Take one as it is or change any piece in it. The price of the box moves with you.">Boxes we have already thought through</Head><BoxGrid boxes={boxes} /></section><Closing title="None of these? Pack your own." text="Tell us who it is for and the finder will put three together. Or open the studio and choose each piece yourself." /></>;
}
