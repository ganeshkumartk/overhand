import { KnotSmall } from '@/components/mark';
import { Photo } from '@/components/photo';
import { Three } from '@/components/landing';
import { Closing, Crumbs, Split } from '@/components/ui';
import { meta } from '@/lib/seo';
export const metadata = meta('/about', 'About us', 'Overhand is a corporate gifting company in Bengaluru. Everyday goods with your logo, and originals made by hand that only we make.');
export default function Page() {
  return (
    <>
      <Crumbs trail={[['About']]} />
      <section className="wrap"><Split wide><Photo name="story-closed" eager sizes="(max-width:1024px) 100vw, 55vw" frame="aspect-4/3 rounded-md" /><div><KnotSmall className="mb-6 h-12 w-auto" /><h1>The first knot anyone learns</h1><p className="mt-5 text-lead">An overhand knot is one turn of a rope through itself. A child can tie it and it holds. We tie one on every box we make.</p><p className="mt-4">It also says what we do. We hand things over.</p></div></Split></section>
      <section className="wrap py-band"><Split top><h2>Why there are two kinds of things here</h2><div className="prose"><p>Most companies need simple gifts most of the time. Three hundred notebooks for a conference. A mug for each new joiner. A pen that costs forty rupees and still writes in March. These should be easy to order, honestly priced and nicely made, so we sell them.</p><p>A few times a year the gift matters more. A client who stayed for ten years, a founder who is leaving, Diwali. For that we make our own things by hand with small workshops, and nobody else has them.</p><p>We did not want to hide one behind the other. Set your budget and you see what it can get you, from a keychain to a brass bowl.</p></div></Split></section>
      <Three items={[['No padding', 'We do not add things to a box to reach a number.'], ['No false hurry', 'There are no countdowns here. If a date is tight we tell you why.'], ['No hidden prices', 'You never have to write to us to learn what something costs.']]} />
      <Closing />
    </>
  );
}
