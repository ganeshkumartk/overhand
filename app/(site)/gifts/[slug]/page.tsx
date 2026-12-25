import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OneOf } from '@/components/one-of';
import { Buy } from '@/components/buy';
import { Shelf } from '@/components/cards';
import { JsonLd } from '@/components/json-ld';
import { LogoOnPhoto } from '@/components/logo-on-photo';
import { Photo, firstPicture } from '@/components/photo';
import { PriceTable } from '@/components/price-table';
import { Crumbs, Head, Rows, Split } from '@/components/ui';
import { CRAFTS, MARKS } from '@/lib/brand';
import { brief, shop } from '@/lib/data';
import { SETS, setOf } from '@/lib/gift-set';
import { inr, lowest, smallest } from '@/lib/price';
import { imageUrl, meta, productLd } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };
/** The static copy (npm run preview) has to stay under 512 files, so there 20 pages carry nine or so gifts each. */
const PREVIEW = process.env.PREVIEW === '1';
export const generateStaticParams = async () => PREVIEW ? Array.from({ length: SETS }, (_, i) => ({ slug: `set-${i}` })) : (await shop()).products.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = (await shop()).product((await params).slug); if (!p) return PREVIEW ? { title: 'Gift' } : {}; const pic = firstPicture(...p.images);
  return meta(`/gifts/${p.slug}`, `${p.name}, corporate gift from ${inr(lowest(p.prices))}`, `${p.blurb} From ${inr(lowest(p.prices))} each before GST, smallest order ${smallest(p.prices)}. With your logo, delivered across India.`, pic ? { openGraph: { images: [imageUrl(pic)] } } : {});
}
const NEXT = { finish: 'This is the one to finish. Add one to use and one to keep.', use: 'This is the one to use. Add one to finish and one to keep.', keep: 'This is the one to keep. Add one to finish and one to use.' };
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!PREVIEW) return <Gift slug={slug} />;
  return <OneOf pages={(await shop()).products.filter(p => setOf(p.slug) === slug).map(p => ({ slug: p.slug, title: `${p.name} | Overhand`, page: <Gift slug={p.slug} /> }))} />;
}
async function Gift({ slug }: { slug: string }) {
  const s = await shop(), p = s.product(slug); if (!p) notFound();
  const cat = s.categories.find(c => c.slug === p.category)!, craft = p.craft ? CRAFTS[p.craft] : undefined, main = firstPicture(...p.images), others = p.images.filter(i => i !== main && firstPicture(i)), inside = s.boxes.filter(b => b.items.includes(p.slug)), mid = (x: typeof p) => Math.log(lowest(x.prices));
  const near = p.shelf ? (['finish', 'use', 'keep'] as const).filter(x => x !== p.shelf).flatMap(x => s.originals.filter(o => o.shelf === x && o.craft !== p.craft).sort((a, b) => Math.abs(mid(a) - mid(p)) - Math.abs(mid(b) - mid(p))).slice(0, 2)) : s.products.filter(o => o.slug !== p.slug && o.category !== p.category && o.range === 'everyday').sort((a, b) => Math.abs(mid(a) - mid(p)) - Math.abs(mid(b) - mid(p))).filter((o, i, l) => l.findIndex(q => q.category === o.category) === i).slice(0, 4);
  const pad = 'p-[clamp(20px,2.4vw,36px)]';
  return (
    <>
      <Crumbs trail={[[cat.name, `/corporate-gifts/${cat.slug}`], [p.name]]} /><JsonLd data={productLd(p, main, cat.name)} />
      <section className="wrap"><div className="tray"><LogoOnPhoto name={main} alt={p.name} can={p.marks.length > 0} />
        <div className={pad}><h1 className="text-[clamp(1.9rem,3.1vw,2.8rem)]">{p.name}</h1><p className="mt-3.5 text-lead">{p.blurb}</p>{p.body && <p className="mt-4">{p.body}</p>}{p.range === 'original' && <p className="mt-4 text-soft">Made only by us.</p>}</div>
        <div className={pad}><Buy slug={p.slug} name={p.name} pieces={[p.prices]} items={[p.slug]} boxed={false} colours={p.colours} days={p.days} studio={p.model && p.marks.length ? `/studio?piece=${p.slug}` : undefined} /></div></div>
        {others.length > 0 && !craft && <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">{others.map(o => <Photo key={o} name={o} sizes="25vw" frame="aspect-square rounded-sm" />)}</div>}</section>
      <section className="wrap py-band"><Split top><div><h2>Details</h2><Rows className="mt-5" rows={[...(p.life ? [['How long it lasts', p.life] as [string, string]] : []), ...(Object.entries(p.spec) as [string, string][]), ['Smallest order', smallest(p.prices).toLocaleString('en-IN')]]} />{p.marks.length > 0 && <><h3 className="mt-9">How your mark goes on</h3><dl className="mt-3 grid gap-2.5">{p.marks.map(m => <div key={m}><dt className="inline font-medium">{m[0].toUpperCase() + m.slice(1)}. </dt><dd className="inline text-soft">{MARKS[m]}</dd></div>)}</dl></>}</div>
        <div><h2 className="mb-3.5">Price by quantity</h2><PriceTable unit="Pieces" pieces={[p.prices]} days={p.days} /><p className="mt-3.5 text-small text-soft">Before GST and delivery. Between two rows the price eases down.{smallest(p.prices) < s.settings.setupFree && ` Below ${s.settings.setupFree} pieces there is one setup charge of ${inr(s.settings.setup)} for your mark.`}</p></div></Split></section>
      {craft && <section className="bg-mist"><div className="wrap py-band"><Split><Photo name={firstPicture(...others, craft.img)} sizes="(max-width:860px) 100vw, 45vw" frame="aspect-4/3 rounded-md" /><div><h2>{craft.name}</h2><p className="mt-2 text-soft">{craft.place}{craft.gi && '. A registered geographical indication.'}</p><p className="mt-4 text-lead">{craft.text}</p><p className="mt-4">{craft.look}</p><p className="mt-4"><Link className="link" href="/craft">More about our crafts</Link></p></div></Split></div></section>}
      <section className="wrap py-band"><Head lead={p.shelf ? NEXT[p.shelf] : 'Things at about the same price from other drawers.'}>{p.shelf ? 'Complete the box' : 'Goes well with'}</Head><Shelf gifts={near.map(brief)} />{inside.length > 0 && <p className="mt-10">It is already packed in {inside.map((b, i) => <span key={b.slug}>{i > 0 && ' and '}<Link className="link" href={`/boxes/${b.slug}`}>{b.name}</Link></span>)}.</p>}</section>
    </>
  );
}
