import { readUpload } from '@/lib/store/files';
import { PICTURE_WIDTHS } from '@/lib/store/rules';

/** Serves files from data/uploads. With ?w=480 a picture is given in the next size up. Names never repeat, so browsers may keep them for good. */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params, w = Number(new URL(req.url).searchParams.get('w')), size = w > 0 ? PICTURE_WIDTHS.slice(0, 3).find(x => x >= w) : undefined, name = path[path.length - 1];
  const f = (size && /_\d+x\d+\.webp$/.test(name) ? await readUpload([...path.slice(0, -1), name.replace(/\.webp$/, `-${size}.webp`)]) : null) ?? await readUpload(path);
  if (!f) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(f.bytes), { headers: { 'Content-Type': f.type, 'Content-Length': String(f.bytes.length), 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
}
