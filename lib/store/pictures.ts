// Turns what is stored for a picture into an address. Safe to use in the browser.
import { PICTURE_WIDTHS } from './rules.ts';

/**
 * A picture is stored in one of two ways.
 * - a key such as "brass-bowl": made from photos/ by scripts/photos.mjs, files in public/img/<key>-<width>.webp
 * - an upload address such as "/uploads/blue-mug-k3f9a2_1600x1200.webp", or the same file name on Vercel Blob
 * The upload address itself is the largest size. Smaller ones have the width in front of the ending.
 */
export const isUpload = (ref: string) => ref.startsWith('/uploads/') || ref.startsWith('https://');
/** Address of a picture at 240, 480, 960 or 1600 pixels wide. */
export function pictureUrl(ref: string, width = 960): string {
  if (!ref) return '';
  const w = PICTURE_WIDTHS.find(x => x >= width) ?? 1600;
  if (!isUpload(ref)) return ref.startsWith('/') ? ref : `/img/${ref}-${w}.webp`;
  return w === 1600 || !/_\d+x\d+\.webp$/.test(ref) ? ref : ref.replace(/\.webp$/, `-${w}.webp`);
}
/** Width and height of an uploaded picture, read from its name. Null for picture keys. */
export function pictureSize(ref: string): { w: number; h: number } | null {
  const m = ref.match(/_(\d+)x(\d+)\.webp$/); return m ? { w: +m[1], h: +m[2] } : null;
}
const BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/uploads\/[a-z0-9_.-]+$/i;
export const isPictureRef = (s: string) => /^[a-z0-9][a-z0-9_-]{0,99}$/i.test(s) || /^\/(uploads|img)\/[a-z0-9][a-z0-9_.-]*\.webp$/i.test(s) || (BLOB.test(s) && s.endsWith('.webp'));
export const isModelRef = (s: string) => /^\/(models|uploads)\/[a-z0-9][a-z0-9_.-]*\.glb$/i.test(s) || (BLOB.test(s) && s.endsWith('.glb'));
