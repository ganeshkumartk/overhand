'use client';
import Link from 'next/link';
import type { Card } from '@/lib/data';
import { useNeed } from '@/lib/need';
import { inr, priceAt, quote, smallest, type Tiers } from '@/lib/price';
import type { GiftBox } from '@/lib/store/types';
import { Photo } from './photo';
import { useShop } from './shop-context';

const title = 'mt-3 decoration-marigold decoration-2 underline-offset-[.2em] group-hover:underline';
/** The price for the number of people set in the header. */
export function Each({ prices }: { prices: Tiers }) {
  const { people } = useNeed(), min = smallest(prices);
  return <>{inr(priceAt(prices, people))}<span className="text-soft"> each{people < min ? `, from ${min}` : ''}</span></>;
}
export const GiftCard = ({ g, sizes = '(max-width:700px) 50vw, 25vw' }: { g: Card; sizes?: string }) => (
  <Link href={`/gifts/${g.slug}`} className="group row-span-2 grid grid-rows-subgrid gap-y-0">
    <Photo name={g.image} alt={g.name} sizes={sizes} frame={`${g.range === 'original' ? 'aspect-4/5' : 'aspect-square'} self-end rounded-sm`} />
    <span className="block pb-[clamp(28px,3.4vw,52px)]"><h3 className={`text-h4 ${title}`}>{g.name}</h3><p className="tabular-nums"><Each prices={g.prices} /></p>{g.range === 'original' && g.life && <p className="text-[.96rem]/snug text-soft">{g.life}</p>}</span>
  </Link>
);
export const Shelf = ({ gifts }: { gifts: Card[] }) => <div className="-mb-[clamp(28px,3.4vw,52px)] grid grid-cols-2 gap-x-[clamp(14px,1.8vw,28px)] md:grid-cols-3 xl:grid-cols-4">{gifts.map(g => <GiftCard key={g.slug} g={g} />)}</div>;

export interface BoxView extends Pick<GiftBox, 'slug' | 'name' | 'line'> { pieces: Tiers[] }
export const BoxCard = ({ b }: { b: BoxView }) => {
  const { settings } = useShop(), { people } = useNeed(), q = Math.max(10, people);
  return (
    <Link href={`/boxes/${b.slug}`} className="group block">
      <Photo name={`box-${b.slug}`} alt={`${b.name} gift box, open`} sizes="(max-width:560px) 100vw, (max-width:900px) 50vw, 33vw" frame="aspect-5/4 rounded-sm bg-shell" />
      <h3 className={title}>{b.name}</h3><p className="text-soft">{b.line}</p><p className="tabular-nums">{inr(quote(settings, b.pieces, q).per)}<span className="text-soft"> a box for {q.toLocaleString('en-IN')}</span></p>
    </Link>
  );
};
export const BoxGrid = ({ boxes }: { boxes: BoxView[] }) => <div className="grid gap-x-[clamp(16px,2vw,32px)] gap-y-[clamp(30px,3.6vw,56px)] sm:grid-cols-2 lg:grid-cols-3">{boxes.map(b => <BoxCard key={b.slug} b={b} />)}</div>;
