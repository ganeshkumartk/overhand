// Pictures and 3D models that people upload. Kept in data/uploads, or on Vercel Blob when BLOB_READ_WRITE_TOKEN is set. Server only.
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dataDir, put, readAll, store, write } from './db.ts';
import { LIMITS, PICTURE_WIDTHS, slugify } from './rules.ts';

export type Kept<T> = { ok: true; value: T } | { ok: false; message: string };
const sorry = (message: string): { ok: false; message: string } => ({ ok: false, message });
export const uploadsDir = () => join(dataDir(), 'uploads');
const TYPES: Record<string, string> = { webp: 'image/webp', glb: 'model/gltf-binary' };

async function keep(name: string, bytes: Buffer): Promise<string> {
  const type = TYPES[name.split('.').pop()!];
  if (process.env.BLOB_READ_WRITE_TOKEN) { const { put: send } = await import('@vercel/blob'); return (await send(`uploads/${name}`, bytes, { access: 'public', addRandomSuffix: false, contentType: type, cacheControlMaxAge: 31536000 })).url; }
  mkdirSync(uploadsDir(), { recursive: true }); const to = join(uploadsDir(), name), half = `${to}.${randomBytes(4).toString('hex')}.part`; await writeFile(half, bytes); await rename(half, to); return `/uploads/${name}`;
}
/** Reads one uploaded file for the public address /uploads/... Null when it is not there. */
export async function readUpload(parts: string[]): Promise<{ bytes: Buffer; type: string } | null> {
  const name = parts.length === 1 ? parts[0] : ''; if (!/^[a-z0-9][a-z0-9_-]*\.(webp|glb)$/i.test(name)) return null;
  try { return { bytes: await readFile(join(uploadsDir(), name)), type: TYPES[name.split('.').pop()!.toLowerCase()] }; } catch { return null; }
}
const base = (name: string, fall: string) => `${(slugify(name.replace(/\.[^.]+$/, '')) || fall).slice(0, 48).replace(/-+$/, '')}-${randomBytes(4).toString('hex')}`;

/** Checks a picture, turns it the right way up, removes hidden data and saves it in four sizes. */
export async function savePicture(bytes: Buffer, name: string): Promise<Kept<string>> {
  if (bytes.length > LIMITS.pictureBytes) return sorry(`${name} is larger than 8 MB. Make it smaller and try again.`);
  const { default: sharp } = await import('sharp');
  try {
    const open = () => sharp(bytes, { limitInputPixels: 60_000_000, failOn: 'error' }), meta = await open().metadata();
    if (!meta.format || !['jpeg', 'png', 'webp'].includes(meta.format)) return sorry(`${name} is not a JPG, PNG or WebP picture.`);
    const big = await open().rotate().resize({ width: PICTURE_WIDTHS[3], height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true }), id = `${base(name, 'picture')}_${big.info.width}x${big.info.height}`;
    for (const w of PICTURE_WIDTHS.slice(0, 3)) await keep(`${id}-${w}.webp`, await open().rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer());
    return { ok: true, value: await keep(`${id}.webp`, big.data) };
  } catch (e) {
    const m = e instanceof Error ? e.message : ''; if (/EROFS|EACCES|ENOENT.*uploads|ENOSPC/.test(m)) return sorry('This server has no disk to keep files on. Set BLOB_READ_WRITE_TOKEN to use Vercel Blob.'); if (/pixel limit/i.test(m)) return sorry(`${name} has too many pixels. Keep it under 60 megapixels.`);
    console.error('[store] picture', m); return sorry(`${name} could not be read as a picture. Open it, save it again as JPG and try once more.`);
  }
}

export interface ModelNotes { notes: string[]; finish: boolean; brand: boolean }
/** Checks that a file is a complete GLB 2.0 and looks for the names that the studio needs. */
export function readGlb(b: Buffer): Kept<ModelNotes> {
  if (b.length < 20 || b.toString('latin1', 0, 4) !== 'glTF') return sorry('This is not a GLB file. Export the model as glTF binary (.glb).');
  if (b.readUInt32LE(4) !== 2) return sorry('This GLB is an old version. Export it again as glTF 2.0.');
  if (b.readUInt32LE(8) !== b.length || b.toString('latin1', 16, 20) !== 'JSON' || 20 + b.readUInt32LE(12) > b.length) return sorry('This GLB file is not complete. Export it again.');
  type Named = { name?: string; uri?: string }; let j: { materials?: Named[]; meshes?: Named[]; nodes?: Named[]; buffers?: Named[]; images?: Named[]; extensionsRequired?: string[] };
  try { j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); } catch { return sorry('This GLB file is damaged. Export it again.'); }
  if ([...(j.buffers ?? []), ...(j.images ?? [])].some(x => x.uri && !x.uri.startsWith('data:'))) return sorry('This model needs other files next to it. Export it again with everything packed inside the GLB.');
  const packed = (j.extensionsRequired ?? []).filter(x => /draco|meshopt|basisu/i.test(x)); if (packed.length) return sorry(`This model uses the compression ${packed.join(', ')}, which the studio cannot open. Export it again without compression.`);
  if (!j.meshes?.length) return sorry('There is no shape in this model.');
  const finish = !!j.materials?.some(m => /^finish([._]|$)/.test(m.name ?? '')), brand = [...j.meshes, ...(j.nodes ?? [])].some(m => /^brand([._]|$)/.test(m.name ?? ''));
  return { ok: true, value: { finish, brand, notes: [...(finish ? [] : ['No material is named "finish", so the colour cannot be changed in the studio.']), ...(brand ? [] : ['No mesh is named "brand", so a logo cannot be placed on it.'])] } };
}
export async function saveModel(bytes: Buffer, name: string): Promise<Kept<{ address: string } & ModelNotes>> {
  if (bytes.length > LIMITS.modelBytes) return sorry(`${name} is larger than 25 MB. Reduce the textures and try again.`); const r = readGlb(bytes); if (!r.ok) return r;
  try { return { ok: true, value: { address: await keep(`${base(name, 'model')}.glb`, bytes), ...r.value } }; } catch (e) { console.error('[store] model', e); return sorry('The model could not be saved. If this server has no disk, set BLOB_READ_WRITE_TOKEN.'); }
}

/* Large files arrive in pieces of 3 MB, because many hosts refuse bigger requests. */
export const PIECE = 3 * 1024 * 1024;
export async function addPiece(upload: string, n: number, bytes: Buffer): Promise<Kept<null>> {
  if (!/^[a-f0-9-]{36}$/.test(upload) || !Number.isInteger(n) || n < 0 || n > 9 || !bytes.length || bytes.length > PIECE) return sorry('This piece of the file cannot be used. Try the upload again.');
  const db = await store(); await db.batch([{ sql: 'DELETE FROM parts WHERE at < ?', args: [Date.now() - 3_600_000] }, { sql: 'INSERT OR REPLACE INTO parts (upload, n, bytes, at) VALUES (?, ?, ?, ?)', args: [upload, n, new Uint8Array(bytes), Date.now()] }], 'write'); return { ok: true, value: null };
}
export async function joinPieces(upload: string, count: number): Promise<Buffer | null> {
  const db = await store(), r = await db.execute({ sql: 'SELECT n, bytes FROM parts WHERE upload = ? ORDER BY n', args: [upload] }); await db.execute({ sql: 'DELETE FROM parts WHERE upload = ?', args: [upload] });
  return r.rows.length === count && r.rows.every((x, i) => Number(x.n) === i) ? Buffer.concat(r.rows.map(x => Buffer.from(x.bytes as ArrayBuffer))) : null;
}

/* Links that were downloaded once are remembered, so the same file can be imported again without a second copy. */
const linkId = (url: string) => createHash('sha256').update(url).digest('hex').slice(0, 40);
export async function savedLinks(): Promise<{ saved: Record<string, string>; failed: Record<string, string> }> {
  const saved: Record<string, string> = {}, failed: Record<string, string> = {}; for (const { value: v } of await readAll<{ url: string; ref: string; why?: string }>('link')) if (v.ref) saved[v.url] = v.ref; else failed[v.url] = v.why ?? ''; return { saved, failed };
}
/** keeps the address of the saved picture, or the reason why there is none */
export const rememberLink = (url: string, ref: string, why = '') => write(put('link', linkId(url), { url, ref, why }, 0));
