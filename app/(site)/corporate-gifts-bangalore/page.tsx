import { Shelf } from '@/components/cards';
import { JsonLd } from '@/components/json-ld';
import { Landing } from '@/components/landing';
import { Closing, Faq, Head, Split } from '@/components/ui';
import { shop } from '@/lib/data';
import { faqLd, meta, orgLd } from '@/lib/seo';
import { cards } from '@/lib/view';
export const metadata = meta('/corporate-gifts-bangalore', 'Corporate gifts in Bangalore, with samples at your office', 'Corporate gifts in Bangalore, from printed mugs to handmade boxes. See a sample at your office, order from 10 pieces and get delivery across the city.');
const QA = [['Can you bring samples to our office?', 'Yes, anywhere in Bengaluru on weekdays. Tell us two or three pieces you are considering and we bring those.'], ['Do you deliver to tech parks?', 'Yes. We need the name of someone who can receive the boxes and the gate rules. Many parks want a pass one day ahead.'], ['Can plants be delivered?', 'Yes. The glazed planter with a live plant is delivered within Bengaluru and by road to nearby cities.']];
export default async function Page() {
  const s = await shop();
  return (
    <>
      <JsonLd data={[orgLd(s.settings), faqLd(QA)]} />
      <Landing crumb="Bengaluru" img="hands-wrapping-gift" title="Corporate gifts in Bengaluru, made close to home" lead="Many of our originals come from Karnataka. The lacquered wood comes from Channapatna on the Mysuru road. The silk comes from Ramanagara and Mysuru. The coffee comes from Kodagu." text="Being close helps you too. We can bring a sample to your office and take it back with your notes the same day." actions={[['/contact', 'Ask for a sample visit'], ['/gifts', 'See all gifts']]} />
      <section className="wrap py-band"><Head>Made in this state</Head><Shelf gifts={cards(s, ['channapatna-pen-stand', 'silk-stole', 'coorg-coffee', 'spinning-tops', 'bidri-box', 'incense', 'sandal-soap', 'desk-planter'])} /></section>
      <section className="wrap pb-band"><Split top><h2>For offices in the city</h2><Faq items={QA} /></Split></section><Closing />
    </>
  );
}
