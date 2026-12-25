import { Photo } from '@/components/photo';
import { Closing, Crumbs, Head, Split } from '@/components/ui';
import { makeDays, totalDays, type Terms } from '@/lib/price';
import { shop } from '@/lib/data';
import { meta } from '@/lib/seo';
export const metadata = meta('/how-it-works', 'How ordering works', 'From choosing a corporate gift to delivery at every door. Five steps, real working days and what you have to do at each one.');
const steps = (s: Terms) => [['Choose', 'About a minute', 'Open a drawer, use the finder or build a box. The price is on the page.'], ['Send the list', 'Same day', 'You get a written quote with GST and dates within one working day.'], ['Approve a sample', `${s.sampleDays} working days`, 'We make one finished piece with your mark. Hold it and change what you do not like.'], ['We make them', `${makeDays(7, 50)} to ${makeDays(15, 1000)} working days`, 'Everyday goods are quicker and handwork takes longer. You collect names and addresses with our link while the workshops do their part.'], ['They arrive', `Up to ${s.transitDays} working days`, 'To one office or to every home. One sheet shows where each box is.']];
export default async function Page() {
  const { settings: s } = await shop(), list = steps(s);
  return (
    <>
      <Crumbs trail={[['How it works']]} />
      <section className="wrap pt-2.5 pb-band"><Head as="h1" lead={`Fifty printed mugs take about ${totalDays(s, 7, 50)} working days from the day you send the list. Fifty handmade boxes take about ${totalDays(s, 15, 50)}.`}>Five steps, and you do three of them</Head>
        <ol className="grid gap-y-6 lg:grid-cols-5">{list.map(([h, t, p], i) => <li key={h} className="lg:pr-6"><span aria-hidden className={`rope mb-4 block max-lg:w-16 ${i === 4 ? 'lg:mr-[40%]' : 'lg:-mr-6'}`} /><h2 className="text-h3">{h}</h2><p className="mt-1 text-soft">{t}</p><p className="mt-2.5">{p}</p></li>)}</ol></section>
      <section className="bg-mist"><div className="wrap py-band"><Split><Photo name="story-thread" sizes="(max-width:860px) 100vw, 50vw" frame="aspect-4/3 rounded-md" /><div><h2>The part we care about most</h2><p className="mt-4 text-lead">Our own box is covered in cloth, lined and tied with one length of cotton rope in an overhand knot. There is no plastic, no ribbon and no shredded filler.</p><p className="mt-4">The rope is long enough to be used again. Everyday goods are packed plainly in paper and carton, and you can ask for our box with them too.</p></div></Split></div></section>
      <Closing />
    </>
  );
}
