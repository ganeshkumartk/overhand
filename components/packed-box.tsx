'use client';
import { asset } from '@/lib/asset';
import layers from '@/lib/layers.json';

const L = layers as Record<string, { x: number; y: number; w: number; h: number }>;
const pc = (n: number) => `${n * 100}%`;

/**
 * A studio photograph that repacks itself. The empty box is one picture and every gift is a cut-out
 * with its own shadow, shot from the same camera, so any three pieces sit in the box as if they were photographed together.
 */
export function PackedBox({ items, eager, className = '' }: { items: { slug: string; name: string }[]; eager?: boolean; className?: string }) {
  const [finish, use, keep] = items;
  return (
    <div className={`relative aspect-8/5 ${className}`} role="img" aria-label={`An open gift box with ${items.map(i => i.name.toLowerCase()).join(', ')}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset('/img/hero-empty-1600.webp')} srcSet={`${asset('/img/hero-empty-960.webp')} 960w, ${asset('/img/hero-empty-1600.webp')} 1600w, ${asset('/img/hero-empty-2000.webp')} 2000w`} sizes="(max-width:860px) 160vw, 100vw" alt="" width={2000} height={1250} fetchPriority={eager ? 'high' : 'auto'} className="absolute inset-0 size-full" />
      {[keep, use, finish].map((g, i) => { const p = g && L[g.slug]; return p && (
        <img key={g.slug} src={asset(`/layers/${g.slug}.webp`)} alt="" className="absolute animate-settle" style={{ left: pc(p.x), top: pc(p.y), width: pc(p.w), height: pc(p.h), animationDelay: `${i * 130}ms` }} />); })}
    </div>
  );
}
