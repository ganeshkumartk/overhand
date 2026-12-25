// The database: one table of documents, one for login attempts and one for files that arrive in pieces.
import { createClient, type Client, type InStatement } from '@libsql/client';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readSeed } from './seed.ts';

export type Kind = 'category' | 'product' | 'box' | 'settings' | 'brief' | 'log' | 'session' | 'secret' | 'seed' | 'link';
export const dataDir = () => process.env.OVERHAND_DATA_DIR || join(/* turbopackIgnore: true */ process.cwd(), 'data');
const place = () => process.env.TURSO_DATABASE_URL || `file:${join(dataDir(), 'overhand.db')}`;
export const isRemote = () => !!process.env.TURSO_DATABASE_URL;

export class StoreError extends Error {}
type Shared = { place: string; db: Promise<Client>; failed?: number };
const g = globalThis as { __overhandStore?: Shared };

async function open(url: string): Promise<Client> {
  if (url.startsWith('file:')) mkdirSync(dirname(url.slice(5)), { recursive: true });
  const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN, timeout: 8000 });
  await db.batch([
    'CREATE TABLE IF NOT EXISTS docs (kind TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, sort REAL NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, PRIMARY KEY (kind, id))',
    'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, n INTEGER NOT NULL, since INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS parts (upload TEXT NOT NULL, n INTEGER NOT NULL, bytes BLOB NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (upload, n))',
  ], 'write');
  await fill(db); return db;
}
/** Loads what is in data/seed and not known to this database yet. What is already there is never changed, and what a person deleted does not come back. */
async function fill(db: Client) {
  const known = new Set((await db.execute("SELECT id FROM docs WHERE kind = 'seed'")).rows.map(r => String(r.id))), now = Date.now(), seed = readSeed();
  const start = Number((await db.execute("SELECT COALESCE(MAX(sort), 0) AS n FROM docs WHERE kind = 'product'")).rows[0].n);
  const add = (kind: Kind, id: string, v: unknown, sort: number): InStatement[] => (known.has(`${kind}/${id}`) ? [] : [['seed', `${kind}/${id}`, {}, 0] as const, [kind, id, v, sort] as const].map(([k, i, x, o]) => ({ sql: 'INSERT OR IGNORE INTO docs (kind, id, json, sort, updated_at) VALUES (?, ?, ?, ?, ?)', args: [k, i, JSON.stringify(x), o, now] })));
  const all = [
    ...seed.categories.flatMap(c => add('category', c.slug, c, c.order)), ...seed.products.flatMap((p, i) => add('product', p.slug, p, start + i + 1)), ...seed.boxes.flatMap((b, i) => add('box', b.slug, b, i + 1)),
    ...(seed.settings ? add('settings', 'main', seed.settings, 0) : []),
  ];
  if (all.length) await db.batch(all, 'write');
}
/** The open database. Opens and fills it on first use. A failure is remembered for five seconds. */
export function store(): Promise<Client> {
  const at = place(), s = g.__overhandStore;
  if (s && s.place === at && !(s.failed && Date.now() - s.failed > 5000)) return s.db;
  const next: Shared = { place: at, db: open(at) }; g.__overhandStore = next;
  next.db.catch(() => { next.failed = Date.now(); }); return next.db;
}
export function closeStore() { const s = g.__overhandStore; g.__overhandStore = undefined; return s?.db.then(d => d.close()).catch(() => {}); }
/**
 * True when the seed files may stand in for the database: during a build, or on a host without a disk to write on.
 * A live site with a database that is briefly away must not show old prices, so there it stays an error and Next.js keeps the last good page.
 */
export const mayUseSeed = () => process.env.NEXT_PHASE === 'phase-production-build' || (!isRemote() && !existsSync(join(dataDir(), 'overhand.db')));

export interface Doc<T> { id: string; value: T; sort: number; updatedAt: number }
export async function readAll<T>(kind: Kind, order = 'sort, id', limit = 100000): Promise<Doc<T>[]> {
  const db = await store(), r = await db.execute({ sql: `SELECT id, json, sort, updated_at FROM docs WHERE kind = ? ORDER BY ${order} LIMIT ?`, args: [kind, limit] });
  return r.rows.map(x => ({ id: String(x.id), value: JSON.parse(String(x.json)) as T, sort: Number(x.sort), updatedAt: Number(x.updated_at) }));
}
export async function readOne<T>(kind: Kind, id: string): Promise<Doc<T> | null> {
  const db = await store(), x = (await db.execute({ sql: 'SELECT id, json, sort, updated_at FROM docs WHERE kind = ? AND id = ?', args: [kind, id] })).rows[0];
  return x ? { id: String(x.id), value: JSON.parse(String(x.json)) as T, sort: Number(x.sort), updatedAt: Number(x.updated_at) } : null;
}
/** adds or replaces. Without a sort value an old one is kept and a new one goes last. */
export const put = (kind: Kind, id: string, v: unknown, sort?: number): InStatement => sort === undefined
  ? { sql: 'INSERT INTO docs (kind, id, json, sort, updated_at) VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(sort), 0) + 1 FROM docs WHERE kind = ?1), ?4) ON CONFLICT (kind, id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at', args: [kind, id, JSON.stringify(v), Date.now()] }
  : { sql: 'INSERT INTO docs (kind, id, json, sort, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET json = excluded.json, sort = excluded.sort, updated_at = excluded.updated_at', args: [kind, id, JSON.stringify(v), sort, Date.now()] };
export const drop = (kind: Kind, id: string): InStatement => ({ sql: 'DELETE FROM docs WHERE kind = ? AND id = ?', args: [kind, id] });
/** all or nothing */
export async function write(...all: InStatement[]) { const db = await store(); await db.batch(all, 'write'); }
