import { createHash } from 'node:crypto';
import { allow, refresh } from '@/components/backroom/guard';
import { applyPlan, readCatalogue } from '@/lib/store';
import { fetchPicture, linkProblem } from '@/lib/store/fetch-picture';
import { rememberLink, savedLinks, savePicture } from '@/lib/store/files';
import { LIMITS } from '@/lib/store/rules';
import { planImport, readSource, wrongFile, type Plan } from '@/lib/store/sheet';
import photos from '@/lib/photos.json';
export const maxDuration = 120;

const bad = (message: string, status = 422) => Response.json({ ok: false, message }, { status });
/** Changes when the file or the catalogue changes, so only what was on the screen can be saved. Taken before links are filled in, because downloading must not change it. */
const stamp = (p: Plan) => createHash('sha256').update(JSON.stringify([p.products.fresh, p.products.changed, p.categories.fresh, p.categories.changed].map(l => l.map(x => 'changes' in x ? [x.row, x.changes] : [x.row, x.value])))).digest('hex').slice(0, 32);

/**
 * do=check: what would change. Nothing is saved.
 * do=pictures: downloads up to six https links, sent as JSON, once the person has said they may use them.
 * do=save: saves the good rows, if they are still what the person saw.
 */
export async function POST(req: Request) {
  const who = await allow(); if (!who) return bad('You are signed out. Sign in again and repeat this. Nothing was saved.', 401);
  const q = new URL(req.url).searchParams, todo = q.get('do'), mode = q.get('mode') === 'prices' ? 'prices' : 'all', name = (q.get('name') ?? 'file.csv').slice(0, 120);
  try {
    if (Number(req.headers.get('content-length') ?? 0) > LIMITS.importBytes + 1000) return bad('The file is larger than 4 MB. Split it into two files and import them one after the other.', 413);
    if (todo === 'pictures') {
      const j = await req.json() as { links?: unknown; rights?: unknown }; if (j.rights !== true) return bad('Say first that you may use these pictures.');
      const links = (Array.isArray(j.links) ? j.links : []).filter((x): x is string => typeof x === 'string' && x.length < 2000).slice(0, 6), { saved: have } = await savedLinks(), no = (l: string, why: string) => rememberLink(l, '', why);
      await Promise.all(links.map(async l => {
        if (have[l]) return; const g = await fetchPicture(l); if (!g.ok) return no(l, g.message);
        const s = await savePicture(g.bytes, decodeURIComponent(new URL(l).pathname.split('/').pop() || 'picture').slice(0, 80)); if (s.ok) await rememberLink(l, s.value); else await no(l, s.message);
      }));
      return Response.json({ ok: true });
    }
    const src = readSource(new Uint8Array(await req.arrayBuffer()), name); if (!src.ok) return bad(src.error);
    const cat = await readCatalogue(), { saved, failed } = await savedLinks(), refuse = linkProblem, keys = new Set([...Object.keys(photos), ...cat.products.flatMap(p => p.images)]), plan = planImport(cat, src.value, { mode, saved, keys, refuse });
    if (todo === 'check') return Response.json({ ok: true, plan, stamp: stamp(planImport(cat, src.value, { mode, refuse })), wrong: wrongFile(src.value, plan), format: src.value.format });
    if (todo !== 'save') return bad('Not found', 404);
    if (stamp(planImport(cat, src.value, { mode, refuse })) !== q.get('stamp')) return bad('Products were changed after you looked at the preview. Check the file again, then save.', 409);
    // now a picture that did not download makes its row wrong. Everything else is the same as in the preview
    const last = planImport(cat, src.value, { mode, saved, failed, refuse, final: true }), r = await applyPlan(who, last, name); if (!r.ok) return bad(r.problems[0].message); refresh();
    return Response.json({ ok: true, ...r.value, same: last.products.same + last.categories.same, plan: { wrong: [...last.categories.wrong, ...last.products.wrong] }, wrong: wrongFile(src.value, last) });
  } catch (e) { console.error('[backroom] import', e); return bad('The database did not answer, so nothing was saved. Try again in a minute.', 500); }
}
