// node scripts/admin-create.mjs            asks for a username and password
// node scripts/admin-create.mjs name pass  takes them as arguments (they stay in the history of your terminal)
// Writes ADMIN_USER, ADMIN_PASSWORD_HASH and SESSION_SECRET to .env.local. Add --print to only show them, for a host such as Vercel.
import { randomBytes, scryptSync } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const args = process.argv.slice(2).filter(a => a !== '--print'), print = process.argv.includes('--print');
const file = process.env.OVERHAND_ENV_FILE || join(import.meta.dirname, '..', '.env.local');
let quiet = false; const out = new Writable({ write(c, _, done) { if (!quiet) process.stderr.write(c); done(); } });
let [user, password] = args;
if (!user || !password) {
  if (!process.stdin.isTTY) fail('Run this in a terminal, or give a username and a password as arguments.');
  const ask = createInterface({ input: process.stdin, output: out, terminal: true });
  user ||= (await ask.question('Username: ')).trim();
  const hidden = async q => { process.stderr.write(q); quiet = true; const a = await ask.question(''); quiet = false; process.stderr.write('\n'); return a; };
  password = await hidden('Password, at least 12 letters (nothing shows while you type): ');
  if ((await hidden('The same password again: ')) !== password) fail('The two passwords are not the same. Nothing was saved.');
  ask.close();
}
if (!/^[\p{L}\p{N}._@-]{3,60}$/u.test(user)) fail('The username needs 3 to 60 letters, numbers, dots or hyphens, with no spaces.');
if (password.length < 12) fail('The password needs at least 12 letters or numbers. Three or four ordinary words are easy to remember.');
if (new Set(password).size < 5 || password.toLowerCase().includes(user.toLowerCase())) fail('This password is too easy to guess. Use different letters and leave the username out of it.');

// a new secret also signs out every browser that is still signed in
// the same form as lib/store/password.ts. There is no $ in it, because .env files treat that as a variable
const salt = randomBytes(16), key = scryptSync(password.normalize('NFKC'), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
const old = existsSync(file) ? readFileSync(file, 'utf8') : '';
const values = { ADMIN_USER: user, ADMIN_PASSWORD_HASH: ['scrypt', 32768, 8, 1, salt.toString('base64url'), key.toString('base64url')].join(':'), SESSION_SECRET: randomBytes(32).toString('base64url') };
const lines = Object.entries(values).map(([k, v]) => `${k}=${v}`);
if (print) { console.log(lines.join('\n')); process.exit(0); }
const rest = old.split(/\r?\n/).filter(l => !/^\s*(ADMIN_USER|ADMIN_PASSWORD_HASH|SESSION_SECRET)\s*=/.test(l)).join('\n').trimEnd();
writeFileSync(file, `${rest ? `${rest}\n\n` : ''}${lines.join('\n')}\n`, { mode: 0o600 }); chmodSync(file, 0o600);
console.log(`Saved for ${user} in ${file}. Restart the website, then sign in at /${process.env.ADMIN_PATH || old.match(/^ADMIN_PATH=["']?([\w-]+)/m)?.[1] || 'packing-room'}.`);
function fail(m) { console.error(m); process.exit(1); }
