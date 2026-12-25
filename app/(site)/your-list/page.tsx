import { ListView } from '@/components/list-view';
import { Crumbs } from '@/components/ui';
import { meta } from '@/lib/seo';
export const metadata = meta('/your-list', 'Your list and estimate', 'Your gifts, quantities, delivery and dates in one estimate.', { robots: { index: false } });
export default function Page() { return <><Crumbs trail={[['Your list']]} /><ListView /></>; }
