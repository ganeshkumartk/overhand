import type { Metadata } from 'next';
import { OCCASIONS } from '@/lib/occasions';
import { getCatalogue } from '@/lib/store';
import { Boxes } from '../boxes';
import { Frame } from '../frame';
import { enter } from '../guard';
export const metadata: Metadata = { title: 'Boxes' };
export default async function Page() {
  const who = await enter(), c = await getCatalogue();
  return <Frame who={who} at="boxes"><Boxes boxes={c.boxes} occasions={OCCASIONS.map(o => [o.slug, o.name])} pieces={c.products.filter(p => p.shelf).map(({ slug, name, shelf, images, active, prices }) => ({ slug, name, shelf: shelf!, image: images[0] ?? '', active, price: prices[0]?.[1] ?? 0 }))} boxPrice={c.settings.boxPrice} /></Frame>;
}
