// Who may come in. Checks the password, slows down guessing and keeps the list of open sessions. Server only.
import { createHash } from 'node:crypto';
import { drop, put, readOne, store, write } from './db.ts';
import { hashPassword, isHash, newId, openSession, sameText, sealSession, verifyPassword, weakPassword } from './password.ts';

export const SESSION_HOURS = 12;
const QUARTER = 15 * 60_000, PER_ADDRESS = 5, FROM_ALL = 40;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const finger = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32);

/** what is still missing before anyone can sign in */
export function missingSetup(): string[] {
  const { ADMIN_USER: u, ADMIN_PASSWORD_HASH: h, SESSION_SECRET: s } = process.env;
  return [...(u?.trim() ? [] : ['ADMIN_USER']), ...(isHash(h) ? [] : ['ADMIN_PASSWORD_HASH']), ...(s && s.length >= 32 ? [] : ['SESSION_SECRET'])];
}
const secret = () => process.env.SESSION_SECRET!;
/** A password changed on the settings page is kept in the database. It stops counting when the one in the environment is set again. */
async function currentHash(): Promise<string> {
  const env = process.env.ADMIN_PASSWORD_HASH!, own = await readOne<{ hash: string; over: string }>('secret', 'password');
  return own && own.value.over === finger(env) && isHash(own.value.hash) ? own.value.hash : env;
}

/** counts a try before the password is looked at, so many tries at once cannot slip through */
async function count(key: string): Promise<{ n: number; since: number }> {
  const db = await store(), now = Date.now();
  const r = await db.execute({ sql: 'INSERT INTO attempts (key, n, since) VALUES (?1, 1, ?2) ON CONFLICT (key) DO UPDATE SET n = CASE WHEN since < ?3 THEN 1 ELSE n + 1 END, since = CASE WHEN since < ?3 THEN ?2 ELSE since END RETURNING n, since', args: [key, now, now - QUARTER] });
  return { n: Number(r.rows[0].n), since: Number(r.rows[0].since) };
}
const forget = async (...keys: string[]) => { const db = await store(); await db.batch([...keys.map(k => ({ sql: 'DELETE FROM attempts WHERE key = ?', args: [k] })), { sql: 'DELETE FROM attempts WHERE since < ?', args: [Date.now() - 90 * 86_400_000] }], 'write'); };

export type SignIn = { ok: true; cookie: string; until: number } | { ok: false; message: string };
export async function signIn(user: string, password: string, address: string): Promise<SignIn> {
  if (missingSetup().length) return { ok: false, message: 'Signing in is not set up yet.' };
  const here = `ip:${finger(address)}`, known = `ok:${finger(address)}`, db = await store();
  const mine = await count(here), later = (since: number) => { const m = Math.max(1, Math.ceil((since + QUARTER - Date.now()) / 60_000)); return { ok: false as const, message: `Too many wrong tries. Wait ${m} ${m === 1 ? 'minute' : 'minutes'} and try again.` }; };
  if (mine.n > PER_ADDRESS) return later(mine.since);
  const all = await count('all');
  // when guesses come from everywhere, only addresses that have signed in before may still try
  if (all.n > FROM_ALL && !(await db.execute({ sql: 'SELECT 1 FROM attempts WHERE key = ?', args: [known] })).rows.length) return later(all.since);
  if (mine.n > 2) await wait(Math.min(4000, 500 * 2 ** (mine.n - 2)));
  const okUser = sameText(user.trim().toLowerCase(), process.env.ADMIN_USER!.trim().toLowerCase()), okPassword = await verifyPassword(password.slice(0, 1000), await currentHash());
  if (!okUser || !okPassword) { const left = PER_ADDRESS - mine.n; return { ok: false, message: `The username or password is not right. ${left > 0 ? `You can try ${left} more ${left === 1 ? 'time' : 'times'}.` : 'Wait 15 minutes and try again.'}` }; }
  await forget(here, 'all'); const now = Date.now(), id = newId(), until = now + SESSION_HOURS * 3_600_000;
  await db.batch([
    { sql: 'INSERT INTO attempts (key, n, since) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET since = excluded.since', args: [known, now] },
    put('session', finger(id), { user: process.env.ADMIN_USER!.trim(), until }, until), { sql: "DELETE FROM docs WHERE kind = 'session' AND sort < ?", args: [now] },
  ], 'write');
  return { ok: true, cookie: sealSession(id, until, secret()), until };
}
/** the signed-in user, or null. Looks at the signature, the time and the list of open sessions. */
export async function readSession(cookie: string | undefined): Promise<{ user: string; until: number } | null> {
  if (missingSetup().length) return null; const id = openSession(cookie, secret()); if (!id) return null;
  const s = await readOne<{ user: string; until: number }>('session', finger(id)); return s && s.value.until > Date.now() && s.value.user === process.env.ADMIN_USER!.trim() ? s.value : null;
}
export async function endSession(cookie: string | undefined) { if (missingSetup().length) return; const id = openSession(cookie, secret()); if (id) await write(drop('session', finger(id))); }
/** Changes the password and signs out every other browser. */
export async function changePassword(now: string, next: string, cookie: string | undefined): Promise<{ ok: true } | { ok: false; field: string; message: string }> {
  const tries = await count('change'); if (tries.n > 8) return { ok: false, field: 'now', message: 'Too many wrong tries. Wait 15 minutes and try again.' };
  if (!(await verifyPassword(now.slice(0, 1000), await currentHash()))) return { ok: false, field: 'now', message: 'That is not the password you use now.' };
  const weak = weakPassword(next, process.env.ADMIN_USER!.trim()); if (weak) return { ok: false, field: 'next', message: weak };
  if (now === next) return { ok: false, field: 'next', message: 'This is the password you already use. Choose another.' };
  const id = openSession(cookie, secret()); await forget('change');
  await write(put('secret', 'password', { hash: await hashPassword(next), over: finger(process.env.ADMIN_PASSWORD_HASH!) }, 0), { sql: "DELETE FROM docs WHERE kind = 'session' AND id <> ?", args: [id ? finger(id) : ''] });
  return { ok: true };
}
