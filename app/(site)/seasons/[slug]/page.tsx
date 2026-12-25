import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Photo } from '@/components/photo';
import { QuoteButton } from '@/components/quote-button';
import { Crumbs } from '@/components/ui';
import { brief, shop } from '@/lib/data';
import { inr, priceAt, smallest } from '@/lib/price';
import { curate, dark, hex, niceDay, orderBy, SEASONS, TIERS, upcoming } from '@/lib/seasons';
import { meta } from '@/lib/seo';

export const revalidate = 3600;
export const generateStaticParams = () => SEASONS.map(s => ({ slug: s.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params, s = SEASONS.find(x => x.slug === slug); if (!s) return {};
  return meta(`/seasons/${s.slug}`, `${s.name} corporate gifts`, `${s.line} ${s.story}`);
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, all = upcoming(), s = all.find(x => x.slug === slug); if (!s) notFound();
  const cards = (await shop()).products.map(brief), others = all.filter(x => x.slug !== slug).slice(0, 4);
  return (
    <>
      <Crumbs trail={[['Festive seasons', '/seasons'], [s.name]]} />
      <section style={{ background: hex(s), color: dark(s) ? '#fff' : '#1f1612' }}><div className="wrap grid animate-arrive items-end gap-x-14 gap-y-6 py-band md:grid-cols-[1.3fr_1fr]">
        <div><h1>{s.name}</h1><p className="mt-4 text-lead">{s.line}</p><p className="mt-3 max-w-[54ch]">{s.story}</p></div>
        <div className="grid justify-items-start gap-3"><p>{niceDay(s.date)}{s.approx && ', to be confirmed'}<br />Confirm by {niceDay(orderBy(s.date))}</p><QuoteButton season={s.name} className="border-ink! bg-paper! text-ink!">Get a quote for this season</QuoteButton></div>
      </div></section>
      {TIERS.map(t => {
        const picks = curate(s, cards, t.lo, t.hi); if (!picks.length) return null;
        return (
          <section key={t.key} className="wrap pt-band"><h2>{t.name}</h2><p className="mt-2 mb-7 text-lead">{t.line}</p>
            <ul className="grid grid-cols-2 gap-x-wall gap-y-8 md:grid-cols-3 lg:grid-cols-6">{picks.map(p => <li key={p.slug}><Link href={`/gifts/${p.slug}`} className="group block no-underline"><Photo name={p.image} alt="" sizes="(max-width:768px) 50vw, 220px" frame="aspect-4/5 rounded-md" /><span className="mt-3 block font-display leading-snug">{p.name}</span><span className="block text-small text-soft">{inr(priceAt(p.prices, Math.max(100, smallest(p.prices))))} each at {Math.max(100, smallest(p.prices))}</span></Link></li>)}</ul>
          </section>
        );
      })}
      <section className="wrap py-band"><h2 className="mb-5">What comes after</h2><ul className="flex flex-wrap gap-2">{others.map(x => <li key={x.slug}><Link href={`/seasons/${x.slug}`} className="inline-flex min-h-11 items-center gap-2.5 rounded-md border border-edge px-4 no-underline hover:border-ink"><span aria-hidden className="size-3 rounded-full" style={{ background: hex(x) }} />{x.name}, {niceDay(x.date, false)}</Link></li>)}</ul></section>
    </>
  );
}
