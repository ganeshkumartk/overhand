import Link from 'next/link';
import { Shelf } from '@/components/cards';
import { Landing, Three } from '@/components/landing';
import { Closing, Head } from '@/components/ui';
import { shop } from '@/lib/data';
import { inr, quote } from '@/lib/price';
import { meta } from '@/lib/seo';
import { boxView, cards, fromDrawers } from '@/lib/view';
export const metadata = meta('/startups', 'Corporate gifts for startups, from 10 pieces', 'Gifts for startups and small teams in India. Mugs, notebooks and handmade boxes from 10 pieces, at a price you can see. No sales call.');
export default async function Page() {
  const s = await shop();
  return (
    <>
      <Landing crumb="Teams of 10 to 50" img="calm-desk-interior" title="Gifts for a team that fits around one table" lead="Ten people is a real order here. You get the same mug, the same sample and the same person on the phone as a company with ten thousand." text="Small orders do cost a little more for each piece because setup is shared by fewer people. We show you that number so you can decide." actions={[['/finder', 'Help me choose'], ['/prices', 'See prices']]} />
      <section className="wrap py-band"><Head lead="With setup and delivery to ten home addresses, before GST.">What ten boxes cost, all in</Head><div className="overflow-x-auto"><table className="sheet tabular-nums"><thead><tr><th>Box</th><th className="r">Each</th><th className="r">Setup</th><th className="r">Delivery</th><th className="r">Total for ten</th></tr></thead><tbody>{['the-notebook-box', 'first-monday', 'quiet-thank-you'].map(s.box).filter(b => b !== undefined).map(b => { const t = quote(s.settings, boxView(s, b).pieces, 10); return <tr key={b.slug}><td><Link className="link" href={`/boxes/${b.slug}`}>{b.name}</Link></td><td className="r">{inr(t.per)}</td><td className="r">{inr(t.setup)}</td><td className="r">{inr(t.delivery)}</td><td className="r font-medium">{inr(t.total)}</td></tr>; })}</tbody></table></div></section>
      <Three items={[['Hiring two people a month?', 'Order 10 welcome boxes. We keep them for 90 days and send one each time someone joins.'], ['First investors', 'Mix two board boxes and eight team boxes in one order. The minimum is for the order and not for each box.'], ['No logo yet?', 'Good. Put the names of the people on it. You will probably change the logo in a year anyway.']]} />
      <section className="wrap py-band"><Head lead="Simple things you can order for ten or twenty people, and four of our own.">Good for small teams</Head><Shelf gifts={[...fromDrawers(s, ['mugs', 'notebooks', 'chocolates', 'bottles']), ...cards(s, ['spinning-tops', 'ceramic-mug', 'cotton-notebook', 'coorg-coffee'])]} /></section><Closing />
    </>
  );
}
