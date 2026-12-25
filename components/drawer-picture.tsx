'use client';
import art from '@/lib/cabinet.json';
import { asset } from '@/lib/asset';
import { Photo } from './photo';

interface Rect { x: number; y: number; w: number; h: number }
const A = art as unknown as { cell?: [number, number]; label?: Rect; openLabel?: Rect; open?: Record<string, Rect> }, [cw, ch] = A.cell ?? [900, 432];
const at = (r: Rect) => ({ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` });
/** One category's drawer, open in the cabinet wall, or its main picture when there is no drawer picture. */
export function DrawerPicture({ slug, image, name }: { slug: string; image: string; name: string }) {
  const r = A.open?.[slug]; if (!r || !A.openLabel) return <Photo name={image} alt="" eager sizes="(max-width:768px) 100vw, 45vw" frame="aspect-16/9 rounded-sm" />;
  return (
    <div role="img" aria-label={`An open drawer of ${name.toLowerCase()}`} className="@container relative aspect-16/9 overflow-hidden rounded-sm bg-cocoa">
      <div className="absolute top-[4%] left-[21%] w-[58%]" style={{ aspectRatio: `${cw} / ${ch}` }}>
        {[-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => <span key={`${x}${y}`} className="absolute size-full bg-cover" style={{ left: `${x * 100}%`, top: `${y * 100}%`, backgroundImage: `url(${asset(`/cabinet/closed-${((x + y * 2 + 9) % 4) + 1}.webp`)})` }} />))}
        <img src={asset(`/cabinet/open-${slug}.webp`)} alt="" className="absolute max-w-none" style={at(r)} />
        <span className="absolute grid place-items-center px-[4%] text-center font-display text-[clamp(.8rem,3.1cqw,1.3rem)]/tight font-medium tracking-tight" style={at(A.openLabel)}>{name}</span>
      </div>
    </div>
  );
}
