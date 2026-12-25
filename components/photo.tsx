import Image from 'next/image';
import photos from '@/lib/photos.json';

interface Meta { w: number; h: number; alt: string; tone: string; by?: string; link?: string; licence?: string }
export const PHOTOS = photos as unknown as Record<string, Meta>;
/** the first of these that exists as a picture */
export const firstPicture = (...keys: (string | undefined)[]) => keys.find(k => k && (PHOTOS[k] || /^(\/|https:)/.test(k))) ?? '';

/** A picture that fills its frame. `name` is a key from photos/ or the address of an upload. The frame decides the shape. */
export function Photo({ name, sizes, eager, alt, className = '', frame = '' }: { name: string; sizes: string; eager?: boolean; alt?: string; className?: string; frame?: string }) {
  const m = PHOTOS[name], own = !m && /^(\/|https:)/.test(name);
  return (
    <span className={`relative block overflow-hidden bg-mist ${frame}`} style={m ? { backgroundColor: m.tone } : undefined}>
      {(m || own) && <Image src={name} alt={alt ?? m?.alt ?? ''} {...(m ? { width: m.w, height: m.h } : { fill: true })} sizes={sizes} preload={eager} loading={eager ? undefined : 'lazy'}
        className={`absolute inset-0 size-full object-cover transition-transform duration-[1400ms] group-hover:scale-[1.025] ${className}`} />}
    </span>
  );
}
