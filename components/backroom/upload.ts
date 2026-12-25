import { LIMITS } from '@/lib/store/rules';
const PIECE = 3 * 1024 * 1024;
export type Uploaded = { ok: true; address: string; notes: string[] } | { ok: false; message: string };
/** Sends a file in pieces of 3 MB, so it also works on hosts that refuse large requests. */
export async function sendFile(base: string, file: File, kind: 'picture' | 'model', step?: (part: number) => void): Promise<Uploaded> {
  const max = kind === 'model' ? LIMITS.modelBytes : LIMITS.pictureBytes; if (file.size > max) return { ok: false, message: `${file.name} is ${(file.size / 1048576).toFixed(1)} MB. The most is ${max / 1048576} MB.` };
  if (!file.size) return { ok: false, message: `${file.name} is empty.` };
  if (kind === 'model' ? !/\.glb$/i.test(file.name) : !/\.(jpe?g|png|webp)$/i.test(file.name)) return { ok: false, message: kind === 'model' ? `${file.name} is not a .glb file.` : `${file.name} is not a JPG, PNG or WebP picture.` };
  const id = crypto.randomUUID(), n = Math.ceil(file.size / PIECE), url = `${base}/files?upload=${id}`;
  try {
    for (let i = 0; i < n; i++) { const r = await fetch(`${url}&n=${i}`, { method: 'POST', body: file.slice(i * PIECE, (i + 1) * PIECE), headers: { 'Content-Type': 'application/octet-stream' } }), j = await r.json(); if (!j.ok) return j; step?.((i + 1) / (n + 1)); }
    return await (await fetch(`${url}&count=${n}&kind=${kind}&name=${encodeURIComponent(file.name)}`, { method: 'POST' })).json();
  } catch { return { ok: false, message: `${file.name} was not saved because the connection stopped. Try it again.` }; }
}
