import { allow } from '@/components/backroom/guard';
import { addPiece, joinPieces, saveModel, savePicture } from '@/lib/store/files';
export const maxDuration = 60;

const bad = (message: string, status = 422) => Response.json({ ok: false, message }, { status });
/** A picture or a 3D model, sent in pieces: ?upload=id&n=0 with the bytes, and at the end ?upload=id&count=3&kind=picture&name=mug.jpg with nothing. */
export async function POST(req: Request) {
  if (!(await allow())) return bad('You are signed out. Sign in again and repeat this.', 401);
  const q = new URL(req.url).searchParams, upload = q.get('upload') ?? '', name = (q.get('name') ?? 'file').slice(0, 120);
  try {
    if (q.has('n')) { if (Number(req.headers.get('content-length') ?? 0) > 3.2 * 1024 * 1024) return bad('This piece is too large.', 413); const r = await addPiece(upload, Number(q.get('n')), Buffer.from(await req.arrayBuffer())); return r.ok ? Response.json({ ok: true }) : bad(r.message); }
    const bytes = await joinPieces(upload, Number(q.get('count'))); if (!bytes) return bad('Some of the file got lost on the way. Try the upload again.');
    if (q.get('kind') === 'model') { const r = await saveModel(bytes, name); return r.ok ? Response.json({ ok: true, address: r.value.address, notes: r.value.notes }) : bad(r.message); }
    const r = await savePicture(bytes, name); return r.ok ? Response.json({ ok: true, address: r.value, notes: [] }) : bad(r.message);
  } catch (e) { console.error('[backroom] upload', e); return bad('The file could not be saved. Try again in a minute.', 500); }
}
