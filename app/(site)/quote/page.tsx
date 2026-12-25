import { QuoteForm } from '@/components/quote-form';
import { Crumbs } from '@/components/ui';
import { meta } from '@/lib/seo';

export const metadata = meta('/quote', 'Get a corporate gift quote', 'Tell us the occasion, the number of people and the budget. Preview your box, send it and follow the quote online.');
export default function Page() {
  return (
    <><Crumbs trail={[['Get a quote']]} /><section className="wrap grid gap-x-[clamp(28px,5vw,88px)] gap-y-7 pt-2.5 pb-band lg:grid-cols-[1fr_1.1fr]">
      <div className="content-start lg:sticky lg:top-28 lg:self-start"><h1>One page, then we take it from here</h1><p className="mt-4.5 text-lead">A written quote with GST and a sample date within one working day. You follow every step on a private page, from our desk to your people.</p></div>
      <QuoteForm />
    </section></>
  );
}
