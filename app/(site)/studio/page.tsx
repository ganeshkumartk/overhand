import { Studio } from '@/components/studio/studio';
import { brief, shop } from '@/lib/data';
import { meta } from '@/lib/seo';
export const metadata = meta('/studio', '3D gift studio, see your logo on it', 'Put your logo or a name on a gift and turn it around in 3D. Change the finish, the box and the rope. You can load your own 3D model too.');
export default async function Page() { const s = await shop(); return <><Studio pieces={s.products.filter(p => p.model).map(brief)} boxes={s.boxes} /><noscript><p className="wrap py-10">The studio needs JavaScript and WebGL.</p></noscript></>; }
