// node scripts/admin-seed.mjs          shows what is in the database
// node scripts/admin-seed.mjs --fresh  throws away categories, products, boxes and settings and loads data/seed again on the next visit. Briefs stay.
import { createClient } from '@libsql/client';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
const file = join(process.env.OVERHAND_DATA_DIR || join(import.meta.dirname, '..', 'data'), 'overhand.db'), url = process.env.TURSO_DATABASE_URL || `file:${file}`;
if (url.startsWith('file:') && !existsSync(file)) { console.log('There is no database yet. It is made on the first visit to the website.'); process.exit(0); }
const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN, timeout: 8000 });
for (const r of (await db.execute('SELECT kind, COUNT(*) AS n FROM docs GROUP BY kind ORDER BY kind')).rows) console.log(String(r.n).padStart(6), r.kind);
if (process.argv.includes('--fresh')) { await db.execute("DELETE FROM docs WHERE kind IN ('category', 'product', 'box', 'settings', 'seed')"); console.log('Emptied. Restart the website and data/seed is loaded again.'); }
db.close();
