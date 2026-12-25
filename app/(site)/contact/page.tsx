import { BriefForm } from '@/components/brief-form';
import { JsonLd } from '@/components/json-ld';
import { Crumbs, Rows, Split } from '@/components/ui';
import { shop } from '@/lib/data';
import { meta, orgLd } from '@/lib/seo';
export const metadata = meta('/contact', 'Contact us', 'Write to Overhand in Bengaluru about corporate gifts. We reply within one working day.');
export default async function Page() {
  const { settings: s } = await shop();
  return <><Crumbs trail={[['Contact']]} /><JsonLd data={[orgLd(s)]} /><section className="wrap pt-2.5 pb-band"><Split top><div><h1>Tell us who it is for</h1><p className="mt-4.5 text-lead">How many people, roughly how much and by when. That is enough to start.</p><Rows className="mt-7" rows={[['Email', <a key="e" className="link" href={`mailto:${s.email}`}>{s.email}</a>], ['Phone', <a key="p" className="link" href={`tel:${s.phone.replace(/ /g, '')}`}>{s.phone}</a>], ['Hours', s.hours], ['Where', s.city]]} /></div><BriefForm note="Who is it for, how many and by when" /></Split></section></>;
}
