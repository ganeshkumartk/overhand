// Passwords and signed session cookies. Server only, but free of Next.js so that it can be tested alone.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const COST = 32768, BLOCK = 8, LANES = 1;
const derive = (password: string, salt: Buffer, size: number, o: ScryptOptions) => new Promise<Buffer>((yes, no) => scrypt(password.normalize('NFKC'), salt, size, { ...o, maxmem: 256 * 1024 * 1024 }, (e, k) => (e ? no(e) : yes(k))));

/** scrypt:cost:block:lanes:salt:key. There is no $ in it, because .env files treat that as a variable. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16), key = await derive(password, salt, 32, { N: COST, r: BLOCK, p: LANES });
  return ['scrypt', COST, BLOCK, LANES, salt.toString('base64url'), key.toString('base64url')].join(':');
}
const parse = (hash: string) => {
  const [kind, n, r, p, salt, key, more] = hash.split(':'), N = Number(n), R = Number(r), P = Number(p);
  if (kind !== 'scrypt' || more !== undefined || !salt || !key || !Number.isInteger(N) || N < 16384 || N > 262144 || (N & (N - 1)) || !(R >= 1 && R <= 16) || !(P >= 1 && P <= 4)) return null;
  const k = Buffer.from(key, 'base64url'); return k.length >= 32 ? { N, r: R, p: P, salt: Buffer.from(salt, 'base64url'), key: k } : null;
};
export const isHash = (hash: string | undefined): hash is string => !!hash && parse(hash) !== null;
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const h = parse(hash); if (!h) return false;
  return timingSafeEqual(await derive(password, h.salt, h.key.length, { N: h.N, r: h.r, p: h.p }), h.key);
}
/** same time for any two texts, whatever their length */
export const sameText = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
export const PASSWORD_LENGTH = 12;
export const weakPassword = (p: string, user = ''): string | null =>
  p.length < PASSWORD_LENGTH ? `Use at least ${PASSWORD_LENGTH} letters or numbers. Three or four ordinary words are easy to remember.` : p.length > 200 ? 'Use at most 200 letters.' : new Set(p).size < 5 ? 'Use more than a few different letters.' : user && p.toLowerCase().includes(user.toLowerCase()) ? 'Leave the username out of the password.' : null;

export const newId = () => randomBytes(24).toString('base64url');
const sign = (body: string, secret: string) => createHmac('sha256', secret).update(`overhand-session:${body}`).digest('base64url');
/** The cookie holds only a random number, the time it ends and a signature. */
export const sealSession = (id: string, until: number, secret: string) => { const body = `${id}.${until}`; return `${body}.${sign(body, secret)}`; };
export function openSession(cookie: string | undefined, secret: string, now = Date.now()): string | null {
  const m = cookie?.match(/^([A-Za-z0-9_-]{20,64})\.(\d{10,16})\.([A-Za-z0-9_-]{43})$/); if (!m) return null;
  if (!sameText(m[3], sign(`${m[1]}.${m[2]}`, secret)) || Number(m[2]) <= now) return null; return m[1];
}
