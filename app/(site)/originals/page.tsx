import { Shelf } from '@/components/cards';
import { Hero } from '@/components/hero';
import { JsonLd } from '@/components/json-ld';
import { Closing, Crumbs, Head } from '@/components/ui';
import { SHELVES } from '@/lib/brand';
import { brief, shop } from '@/lib/data';
import { listLd, meta } from '@/lib/seo';
export const metadata = meta('/originals', 'Handmade corporate gifts, made only by us', 'Handmade corporate gifts from small Indian workshops. Brass, lacquered wood, stoneware, leather, silk and food, from 10 pieces, with names engraved.');
export default async function Page() {
  const s = await shop();
  return (
    <>
      <Crumbs trail={[['Originals']]} /><JsonLd data={[listLd('Originals', s.originals.map(p => [p.name, `/gifts/${p.slug}`]))]} />
      <section className="wrap pt-2.5 pb-[clamp(30px,4vw,56px)]"><h1>The things only we make</h1><p className="mt-4 max-w-[60ch] text-lead">{s.originals.length} pieces from small workshops, in three shelves. Take one, or put three in a box.</p></section>
      {(['keep', 'use', 'finish'] as const).map(k => <section key={k} id={k} className="wrap scroll-mt-24 pb-band"><Head lead={`${SHELVES[k].line} ${SHELVES[k].why}`}>{SHELVES[k].name}</Head><Shelf gifts={s.originals.filter(p => p.shelf === k).map(brief)} /></section>)}
      <Hero originals={s.originals.map(brief)} /><Closing />
    </>
  );
}
