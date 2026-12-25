import Link from 'next/link';
import { Photo } from '@/components/photo';
import { Crumbs, Split } from '@/components/ui';
import { CRAFTS } from '@/lib/brand';
import { shop } from '@/lib/data';
import { meta } from '@/lib/seo';
export const metadata = meta('/craft', 'Indian crafts behind the gifts', 'Channapatna lac turning, Bidriware, mulberry silk, beaten brass and handloom. How each craft is done, where it comes from and how to tell it is real.');
export default async function Page() {
  const { originals } = await shop();
  return (
    <>
      <Crumbs trail={[['Craft']]} />
      <section className="wrap pt-2.5 pb-8"><Split className="items-end!"><h1>How it is made, and how to tell</h1><p className="text-lead">Our originals are made by hand. The word is used for almost everything now, so for each craft we tell you what to look for.</p></Split></section>
      <section className="wrap pb-band">{Object.entries(CRAFTS).filter(([, c]) => c.text.length > 90).map(([k, c], i) => (
        <article key={k} id={k} className="scroll-mt-24 py-[clamp(26px,3.6vw,52px)]"><Split wide={i % 2 === 0}>
          <Photo name={c.img} sizes="(max-width:860px) 100vw, 55vw" frame={`rounded-md ${i % 2 ? 'aspect-4/3 md:order-2' : 'aspect-3/2'}`} />
          <div><h2>{c.name}</h2><p className="mt-2 text-soft">{c.place}{c.gi && '. A registered geographical indication.'}</p><p className="mt-4 text-lead">{c.text}</p><p className="mt-4">{c.look}</p><p className="mt-4 text-small">{originals.filter(g => g.craft === k).map((g, j) => <span key={g.slug}>{j > 0 && ', '}<Link className="link" href={`/gifts/${g.slug}`}>{g.name}</Link></span>)}</p></div>
        </Split></article>))}</section>
      <section className="on-dark bg-cocoa"><div className="wrap py-band"><Split top><h2>What we ask of a workshop, and of ourselves</h2><div><p className="text-lead">We pay for the sample even if you do not order. We do not ask a workshop to lower a price it has already agreed. We print the name of the workshop on the card.</p><p className="mt-4 text-soft">In return we ask for honest dates. If a loom is busy till October we want to hear that in August.</p></div></Split></div></section>
    </>
  );
}
