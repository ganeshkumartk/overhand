'use client';
// Sending an enquiry and following it. The static preview has no server, so there it is all kept on the visitor's own device and says so.
import { useSyncExternalStore } from 'react';
import { refOf, STAGES, type Track, type Wish } from './journey';

export const DEMO = !!process.env.NEXT_PUBLIC_PREVIEW;
const SERVER = process.env.NEXT_PUBLIC_BRIEF_ENDPOINT ?? '/api/brief';
export interface Mine { id: string; key: string; ref: string; at: string; company: string }
export interface Sending { name: string; company: string; email: string; phone: string; note: string; summary: string; website?: string; wish?: Wish }

const MINE = 'overhand-enquiries', KEPT = 'overhand-demo', none: Mine[] = [], heard = new Set<() => void>();
const read = <T,>(k: string, empty: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') as T) ?? empty; } catch { return empty; } };
const held: Record<string, unknown> = {};
function keep(k: string, v: unknown) { held[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: kept until the tab closes */ } }
let mine: Mine[] | null = null;
const load = () => (mine ??= read<Mine[]>(MINE, none));
export const useMine = () => useSyncExternalStore(f => (heard.add(f), () => void heard.delete(f)), load, () => none);
function remember(m: Mine) { mine = [m, ...load().filter(x => x.id !== m.id)].slice(0, 12); keep(MINE, mine); heard.forEach(f => f()); }
const demos = () => (held[KEPT] as Record<string, Track> | undefined) ?? read<Record<string, Track>>(KEPT, {});

export async function send(v: Sending): Promise<Mine | 'kept' | null> {
  if (DEMO) {
    const at = new Date().toISOString(), key = Math.random().toString(16).slice(2).padEnd(12, '0'), id = `demo-${Date.now()}`, ref = refOf(key);
    keep(KEPT, { ...demos(), [id]: { id, ref, at, name: v.name, company: v.company, note: v.note, summary: v.summary, status: 'new', wish: v.wish, thread: [], moved: { new: at } } satisfies Track });
    const m = { id, key, ref, at, company: v.company }; remember(m); return m;
  }
  try {
    const r = await fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }); if (!r.ok) return null;
    const j = (await r.json().catch(() => ({}))) as { id?: string; key?: string; ref?: string }; if (!j.id || !j.key) return 'kept';
    const m = { id: j.id, key: j.key, ref: j.ref ?? '', at: new Date().toISOString(), company: v.company }; remember(m); return m;
  } catch { return null; }
}
/** 'none' when the link does not match anything, null when it could not be asked */
export async function follow(id: string, key: string, act?: { say?: string; approve?: boolean }): Promise<Track | 'none' | null> {
  if (DEMO) {
    const t = demos()[id]; if (!t) return 'none'; if (!act) return t;
    const at = new Date().toISOString(), n: Track = { ...t };
    if (act.say?.trim()) n.thread = [...t.thread, { at, from: 'client', text: act.say.trim() }];
    if (act.approve && t.status === 'quoted') { n.status = 'approved'; n.moved = { ...t.moved, approved: at }; }
    keep(KEPT, { ...demos(), [id]: n }); return n;
  }
  try {
    const r = await fetch(act ? '/api/track' : `/api/track?id=${encodeURIComponent(id)}`, { cache: 'no-store', headers: { 'x-key': key, ...(act && { 'Content-Type': 'application/json' }) }, ...(act && { method: 'POST', body: JSON.stringify({ id, ...act }) }) });
    return r.ok ? ((await r.json()) as Track) : r.status === 404 ? 'none' : null;
  } catch { return null; }
}
/** Preview only: play the studio's part so the whole journey can be shown. */
export function demoNext(id: string): Track | null {
  const t = demos()[id]; if (!t) return null;
  const i = STAGES.findIndex(s => s.id === t.status), next = STAGES[Math.min(STAGES.length - 1, i + 1)].id, at = new Date().toISOString(), n: Track = { ...t, status: next, moved: { ...t.moved, [next]: at } };
  if (next === 'quoted') { const people = t.wish?.people || 50; n.offer = { each: Math.round((t.wish?.budget || 1000) * 0.94), people, extras: 25 * people + 500, validTill: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), arriveBy: t.wish?.by || '', note: 'An example quote. Real prices are written by the studio.', at }; }
  keep(KEPT, { ...demos(), [id]: n }); return n;
}
