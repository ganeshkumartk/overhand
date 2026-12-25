import Link from 'next/link';
import type { Occasion } from '@/lib/occasions';
import { Photo } from './photo';
export const OccasionIndex = ({ items }: { items: Occasion[] }) => (
  <div className="border-t border-line">{items.map(o => (
    <Link key={o.slug} href={`/occasions/${o.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-1 border-b border-line py-[clamp(12px,1.5vw,18px)] md:grid-cols-[1.15fr_1fr_auto]">
      <span><strong className="marker font-display text-[clamp(1.5rem,2.9vw,2.5rem)]/[1.12] font-medium tracking-[-.035em] group-hover:bg-size-[100%_46%]">{o.name}</strong></span>
      <span className="text-soft max-md:row-start-2">{o.when}</span>
      <Photo name={`box-${o.boxes[0]}`} alt="" sizes="130px" frame="aspect-4/3 w-[clamp(76px,9vw,124px)] rounded-sm max-md:row-span-2" />
    </Link>))}</div>
);
