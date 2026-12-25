import { Finder } from '@/components/finder';
import { brief, shop } from '@/lib/data';
import { meta } from '@/lib/seo';
export const metadata = meta('/finder', 'Corporate gift finder, five questions', 'Answer five short questions and get gifts that fit your people, your number and your budget, from ₹100 a person to a handmade box. With prices and dates.');
export default async function Page() { const s = await shop(); return <Finder originals={s.originals.map(brief)} everyday={s.everyday.map(brief)} />; }
