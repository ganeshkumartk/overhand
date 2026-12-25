import { JsonLd } from '@/components/json-ld';
import { Closing, Crumbs, Faq, Split } from '@/components/ui';
import { FAQ } from '@/lib/help';
import { faqLd, meta } from '@/lib/seo';
export const metadata = meta('/questions', 'Questions about ordering', 'Smallest order, samples, names on gifts, delivery across India and what happens if something breaks.');
export default function Page() {
  return <><Crumbs trail={[['Questions']]} /><JsonLd data={[faqLd(FAQ.flatMap(f => f[1]))]} /><section className="wrap pt-2.5 pb-band"><h1 className="mb-11">Questions people ask first</h1>{FAQ.map(([h, l]) => <Split key={h} top className="pb-13"><h2>{h}</h2><Faq items={l} /></Split>)}</section><Closing title="Something else?" text="Ask us directly. A person reads it." /></>;
}
