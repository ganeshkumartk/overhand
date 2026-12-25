import { asset } from './asset';
import { isUpload, pictureUrl } from './store/pictures';
/** Pictures in photos/ and uploads are resized ahead of time. This only chooses the right file. */
export default function loader({ src, width }: { src: string; width: number }) {
  if (process.env.NEXT_PUBLIC_PREVIEW) width = 960; // the static copy carries one size of each picture
  if (!isUpload(src)) return src.startsWith('/') ? `${asset(src)}?w=${width}` : asset(`/img/${src}-${width}.webp`);
  const u = pictureUrl(src, width); return u.startsWith('/') ? asset(u) : u;
}
