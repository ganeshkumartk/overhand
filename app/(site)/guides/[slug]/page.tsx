import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuideGrid } from '@/components/guide-grid';
import { JsonLd } from '@/components/json-ld';
import { Photo } from '@/components/photo';
import { Closing, Crumbs, Head, Split } from '@/components/ui';
import { GUIDE_TEXT } from '@/content/guides';
import { GUIDES } from '@/lib/guides';
import { meta } from '@/lib/seo';
import { SITE } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, g = GUIDES.find(x => x.slug === slug);
  return g ? meta(`/guides/${slug}`, g.title, g.desc, { openGraph: { images: [`/img/${g.img}-960.webp`] } }) : {};
}
export default async function Page({ params }: Props) {
  const { slug } = await params, g = GUIDES.find(x => x.slug === slug); if (!g) notFound();
  return (
    <>
      <Crumbs trail={[['Guides', '/guides'], [g.name]]} />
      <JsonLd data={{ '@type': 'Article', headline: g.title, description: g.desc, datePublished: g.date, dateModified: g.date, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@id': `${SITE.domain}/#org` }, image: `${SITE.domain}/img/${g.img}-960.webp`, mainEntityOfPage: `${SITE.domain}/guides/${slug}` }} />
      <article className="wrap"><Split wide className="mb-11"><Photo name={g.img} eager sizes="(max-width:1024px) 100vw, 55vw" frame="aspect-3/2 rounded-md" /><div><h1>{g.name}</h1><p className="mt-4 text-soft">{g.mins} minute read. Updated {new Date(`${g.date}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.</p></div></Split><div className="prose mx-auto">{GUIDE_TEXT[slug]}</div></article>
      <section className="wrap py-band"><Head>Read next</Head><GuideGrid slugs={GUIDES.filter(x => x !== g).slice(0, 3).map(x => x.slug)} /></section><Closing />
    </>
  );
}
