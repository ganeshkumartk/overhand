import { refOf, type Track } from '@/lib/journey';
import { senderBrief } from '@/lib/store';
import type { Brief } from '@/lib/store/types';

/** The sender's view of one enquiry. The key from their private link travels in a header, so it stays out of server logs and addresses. */
const hits = new Map<string, number[]>(), WINDOW = 600_000;
const view = (b: Brief): Track => ({ id: b.id, ref: refOf(b.key!), at: b.at, name: b.name, company: b.company, note: b.note, summary: b.summary, status: b.status, wish: b.wish, offer: b.offer, thread: b.thread ?? [], moved: b.moved ?? {} });
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const ask = async (req: Request, id: unknown, act?: { say?: string; approve?: boolean }) => {
  const key = req.headers.get('x-key') ?? '';
  try { const b = typeof id === 'string' && id.length < 60 && key ? await senderBrief(id, key, act) : null; return b ? reply(view(b)) : reply({ error: 'No enquiry matches this link' }, 404); }
  catch (e) { console.error('[track]', e); return reply({ error: 'Not available just now' }, 503); }
};
export const GET = (req: Request) => ask(req, new URL(req.url).searchParams.get('id'));
export async function POST(req: Request) {
  const now = Date.now(), ip = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ?? 'local', recent = (hits.get(ip) ?? []).filter(t => now - t < WINDOW);
  if (recent.length >= 20) return reply({ error: 'Too many messages. Please try again in ten minutes.' }, 429);
  if (Number(req.headers.get('content-length') ?? 0) > 20_000) return reply({ error: 'Too long' }, 413);
  let j: Record<string, unknown>; try { j = await req.json(); if (!j || typeof j !== 'object') throw 0; } catch { return reply({ error: 'Not readable' }, 400); }
  if (hits.size > 5000) hits.clear(); hits.set(ip, [...recent, now]);
  return ask(req, j.id, { ...(typeof j.say === 'string' && { say: j.say }), approve: j.approve === true });
}
