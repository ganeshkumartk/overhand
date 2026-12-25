import Link from 'next/link';
import { Photo } from './photo';
import { GUIDES } from '@/lib/guides';
export const GuideGrid = ({ slugs }: { slugs?: string[] }) => (
  <div className="grid gap-x-[clamp(16px,2vw,32px)] gap-y-[clamp(26px,3vw,44px)] sm:grid-cols-2 lg:grid-cols-3">{(slugs ? slugs.map(s => GUIDES.find(g => g.slug === s)!) : GUIDES).map(g => (
    <Link key={g.slug} href={`/guides/${g.slug}`} className="group block"><Photo name={g.img} alt="" sizes="(max-width:560px) 100vw, 33vw" frame="aspect-3/2 rounded-sm" /><h3 className="mt-3.5 decoration-marigold decoration-2 underline-offset-[.2em] group-hover:underline">{g.name}</h3><p className="text-soft">{g.mins} minute read</p></Link>))}</div>
);
