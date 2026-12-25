import Link from 'next/link';
import { Worlds } from '@/components/worlds';
import { QuoteButton } from '@/components/quote-button';
import { SeasonRow } from '@/components/season-row';
import { Quantity } from '@/components/crowd';
import { GuideGrid } from '@/components/guide-grid';
import { Hero } from '@/components/hero';
import { JsonLd } from '@/components/json-ld';
import { Ladder } from '@/components/ladder';
import { OccasionIndex } from '@/components/occasion-index';
import { Photo } from '@/components/photo';
import { TrayLinks } from '@/components/tray-links';
import { ButtonLink, Closing, Head, Split } from '@/components/ui';
import { CRAFTS } from '@/lib/brand';
import { brief, drawers, shop } from '@/lib/data';
import { OCCASIONS } from '@/lib/occasions';
import { inr } from '@/lib/price';
import { meta, orgLd } from '@/lib/seo';
import { SITE } from '@/lib/site';

const TITLE = 'Corporate gifts in India, from everyday to handmade';
export const metadata = { ...meta('/', TITLE, 'Corporate gifts for teams and clients across India. Notebooks, mugs, electronics, food and clothing with your logo, plus handmade originals. Prices shown for your number of people.'), title: { absolute: `${TITLE} | ${SITE.name}` } };

export default async function Home() {
  const s = await shop(), d = await drawers(), low = Math.min(...d.filter(x => x.from).map(x => x.from)), everyday = s.everyday.length ? s.everyday : s.products, sample = s.everyday.find(p => p.category === 'mugs') ?? s.product('ceramic-mug') ?? s.products[0];
  return (
    <>
      <JsonLd data={[orgLd(s.settings), { '@type': 'WebSite', url: SITE.domain, name: SITE.name, inLanguage: 'en-IN' }]} />
      <section data-ground className="bg-shell">
        <div className="wrap grid items-end gap-x-14 gap-y-4 pt-[clamp(20px,4vh,48px)] pb-[clamp(22px,3.6vh,40px)] lg:grid-cols-[1.35fr_1fr]"><h1>Gifts for your company. Open a drawer.</h1><p className="max-w-[46ch] text-lead">{s.products.length} things in {d.length} categories with your name on them. They start at {inr(low)} and end with pieces only we make.</p></div>
        <Worlds drawers={d} />
      </section>
      <section className="wrap pt-band"><Split className="mb-8 items-end!"><h2>The next reasons to give</h2><div className="grid justify-items-start gap-4"><p className="text-lead">Every festival has sets already picked for it, and a date to confirm by.</p><QuoteButton>Plan a gift in two minutes</QuoteButton></div></Split><SeasonRow /></section>
      <section className="wrap py-band"><Head lead="Move it from a pen to something they will show at home. Prices follow the number of people at the top of the page.">What does this much get me?</Head><Ladder gifts={everyday.map(brief)} /></section>
      <Hero originals={s.originals.map(brief)} />
      <section className="on-dark bg-cocoa"><div className="wrap py-band"><Split wide><Photo name="story-name" sizes="(max-width:1024px) 100vw, 55vw" frame="aspect-5/4 rounded-md" />
        <div><h2>See your logo on it before you spend anything</h2><p className="mt-5 text-lead">Put a logo or a name on a piece in the 3D studio, turn it around and save the photograph for your manager.</p><p className="mt-4 text-soft">You can also bring a 3D model of your own product and see it in the same light.</p><div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><ButtonLink href="/studio">Open the 3D studio</ButtonLink><Link href="/guides/where-to-put-your-logo" className="link py-2.5">Where a logo should go</Link></div></div></Split></div></section>
      <section className="wrap py-band"><Split className="items-end!"><h2>Ten people or three thousand</h2><p className="text-lead">Slide it. The whole site changes its prices to your number, so you never have to ask for a bulk rate.</p></Split><Quantity gift={brief(sample)} /><div className="mt-8 flex flex-wrap gap-3"><ButtonLink kind="line" href="/startups">For a small team</ButtonLink><ButtonLink kind="line" href="/bulk-orders">For a big order</ButtonLink></div></section>
      <section className="wrap pb-band"><Head>What is it for?</Head><OccasionIndex items={OCCASIONS} /></section>
      <section className="bg-mist"><div className="wrap py-band"><Split className="mb-10 items-end!"><h2>Our originals have a maker</h2><p className="text-lead">The card in the box names the workshop, the town and how the piece was made.</p></Split>
        <TrayLinks cells={([['channapatna', 'wooden-turned-toys-or-lacquer-wood'], ['loom', 'hands-weaving-loom'], ['leather', 'hands-leather-stitching']] as const).map(([c, img], i) => ({ href: `/craft#${c}`, img, title: CRAFTS[c].name, sub: CRAFTS[c].place, text: i ? CRAFTS[c].look : CRAFTS[c].text }))} /></div></section>
      <section className="wrap py-band"><Head>Before you ask your finance team</Head><GuideGrid slugs={['gift-tax-guide-india', 'corporate-gift-budget-india', 'diwali-gift-planning-calendar']} /></section>
      <Closing />
    </>
  );
}
