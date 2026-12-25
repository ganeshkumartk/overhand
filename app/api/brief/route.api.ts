import { addBrief, changeBrief, getSettings } from '@/lib/store';
import { refOf } from '@/lib/journey';
import { checkWish, tidy } from '@/lib/store/validate';

/**
 * Receives a brief from the website. It is saved first and can be read in the admin under Briefs.
 * After that a copy goes out if BRIEF_WEBHOOK_URL is set (a CRM, Slack or Zapier address), or RESEND_API_KEY with BRIEF_TO and BRIEF_FROM for email.
 * The answer is 200 once the brief is safe in one of those places. Otherwise the page asks the visitor to email the text.
 */
const hits = new Map<string, number[]>(), WINDOW = 600_000;
const cut = (v: unknown, max: number) => (typeof v === 'string' ? tidy(v, true).slice(0, max) : '');

async function forward(b: Record<'name' | 'company' | 'email' | 'phone' | 'note' | 'summary', string>): Promise<'sent' | 'failed' | null> {
  const { BRIEF_WEBHOOK_URL: hook, RESEND_API_KEY: key, BRIEF_TO: to, BRIEF_FROM: from } = process.env; if (!hook && !(key && to && from)) return null;
  const text = `${b.name}, ${b.company}\n${b.email} ${b.phone}\n\n${b.note}\n\n${b.summary}`, signal = AbortSignal.timeout(8000);
  try {
    const r = hook
      ? await fetch(hook, { signal, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...b, text, site: (await getSettings()).name }) })
      : await fetch('https://api.resend.com/emails', { signal, method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to, reply_to: b.email, subject: `Gift brief from ${b.company}`, text }) });
    return r.ok ? 'sent' : 'failed';
  } catch { return 'failed'; }
}

export async function POST(req: Request) {
  const now = Date.now(), ip = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ?? 'local', recent = (hits.get(ip) ?? []).filter(t => now - t < WINDOW);
  if (recent.length >= 5) return Response.json({ error: 'Too many briefs from this address. Please try again in ten minutes.' }, { status: 429 });
  if (Number(req.headers.get('content-length') ?? 0) > 100_000) return Response.json({ error: 'This brief is too long' }, { status: 413 });
  let body: Record<string, unknown>; try { const j = await req.json(); if (!j || typeof j !== 'object') throw 0; body = j; } catch { return Response.json({ error: 'Not readable' }, { status: 400 }); }
  if (body.website) return Response.json({ ok: true }); // filled only by bots
  const b = { name: cut(body.name, 120), company: cut(body.company, 160), email: cut(body.email, 200), phone: cut(body.phone, 40), note: cut(body.note, 4000), summary: cut(body.summary, 6000) }, wish = checkWish(body.wish);
  let id = '', key = ''; try { const r = await addBrief({ ...b, wish }); if (!r.ok) return Response.json({ error: 'Name, company and a valid email are needed' }, { status: 422 }); id = r.value.id; key = r.value.key!; } catch (e) { console.error('[brief] not saved', e); }
  if (hits.size > 5000) for (const [k, t] of hits) if (now - t[t.length - 1] > WINDOW) hits.delete(k); hits.set(ip, [...recent, now]);
  const about = wish ? `For ${wish.people || '?'} people, up to Rs ${wish.budget || '?'} each${wish.season ? `, ${wish.season}` : ''}${wish.by ? `, needed by ${wish.by}` : ''}` : '';
  const copy = await forward({ ...b, note: [about, b.note].filter(Boolean).join('\n') }); if (id && copy) await changeBrief(null, id, { copy }).catch(() => {});
  return id || copy === 'sent' ? Response.json({ ok: true, ...(id && { id, key, ref: refOf(key) }) }) : Response.json({ error: 'The brief could not be kept' }, { status: 503 });
}
