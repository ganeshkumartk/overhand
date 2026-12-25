import { GuideGrid } from '@/components/guide-grid';
import { Closing, Crumbs, Head } from '@/components/ui';
import { meta } from '@/lib/seo';
export const metadata = meta('/guides', 'Corporate gifting guides', 'Short guides on corporate gifting in India. Tax limits, budgets, Diwali dates, welcome kits and where to put a logo.');
export default function Page() { return <><Crumbs trail={[['Guides']]} /><section className="wrap pt-2.5 pb-band"><Head as="h1">Short guides for whoever has to decide</Head><GuideGrid /></section><Closing /></>; }
