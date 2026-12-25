import Link from 'next/link';
import { Calculator, type Choice } from '@/components/calculator';
import { Closing, Crumbs, Head, Split } from '@/components/ui';
import { drawers, shop } from '@/lib/data';
import { inr } from '@/lib/price';
import { meta } from '@/lib/seo';
export const metadata = meta('/prices', 'Corporate gift prices in India, shown openly', 'See what corporate gifts cost at 10, 100 or 5,000 pieces. Every line of the price is shown for everyday goods and handmade boxes. No enquiry needed to see a number.');
export default async function Page() {
  const s = await shop(), d = await drawers(), t = s.settings;
  const choices: Choice[] = [...s.boxes.map(b => ({ slug: b.slug, name: b.name, group: 'Boxes made only by us', boxed: true, days: 15, items: b.items.map(i => { const p = s.product(i)!; return { slug: p.slug, name: p.name, prices: p.prices }; }) })), ...d.flatMap(c => s.products.filter(p => p.category === c.slug).map(p => ({ slug: p.slug, name: p.name, group: c.name, boxed: false, days: p.days, items: [{ slug: p.slug, name: p.name, prices: p.prices }] })))];
  const why = [['We print our prices', 'Most sellers we looked at ask you to write in for a corporate price. That costs you two days. Here you can take a number to your manager this evening.'], ['One price for everyone', 'A startup ordering 100 and a bank ordering 100 pay the same. We do not keep a second list for people who ask nicely.'], ['Everyday goods fall faster', 'A printed mug drops in price quickly as the number grows, because the machine is already set up. A mug thrown by hand falls slowly. The hour of work is the same hour.'], ['What is not included', `GST is added on the quote because the rate depends on what you choose. Delivery is its own line. Below ${t.setupFree} pieces there is a single charge of ${inr(t.setup)} for preparing your mark.`]];
  return (
    <>
      <Crumbs trail={[['Prices']]} />
      <section className="wrap pt-2.5 pb-band"><Head as="h1" lead="So here they are. Choose anything, change the number and see each line move.">You should not have to write to us to see a price</Head><Calculator choices={choices} /></section>
      <section className="bg-mist"><div className="wrap py-band"><Head>Where each category starts</Head><ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{d.filter(c => c.count).map(c => <li key={c.slug} className="border-b border-line"><Link href={`/corporate-gifts/${c.slug}`} className="flex items-baseline justify-between gap-4 py-3"><span className="marker">{c.name}</span><span className="tabular-nums">from {inr(c.from)}</span></Link></li>)}</ul></div></section>
      <section className="wrap py-band"><Split top><h2>Why it costs what it costs</h2><div className="grid gap-7">{why.map(([h, x]) => <div key={h}><h3>{h}</h3><p className="mt-2.5">{x}</p></div>)}</div></Split></section>
      <Closing title="Need a number for your finance team?" text="Add things to your list and it becomes a clear estimate with quantities, dates and delivery. Copy it into an email." />
    </>
  );
}
