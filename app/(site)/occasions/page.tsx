import { OccasionIndex } from '@/components/occasion-index';
import { Closing, Crumbs, Head } from '@/components/ui';
import { OCCASIONS } from '@/lib/occasions';
import { meta } from '@/lib/seo';
export const metadata = meta('/occasions', 'Corporate gifts by occasion', 'Welcome kits, Diwali, client thank yous, work anniversaries, farewells, events and New Year. What to give, when to order and what it costs.');
export default function Page() { return <><Crumbs trail={[['Occasions']]} /><section className="wrap pt-2.5 pb-band"><Head as="h1" lead="Each page tells you what works, what to avoid and when to start.">What is the occasion?</Head><OccasionIndex items={OCCASIONS} /></section><Closing /></>; }
