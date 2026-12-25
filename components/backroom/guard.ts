import 'server-only';
import { headers, cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminPath, DOOR } from '@/lib/store/admin-path';
import { readSession } from '@/lib/store/auth';

export const COOKIE = 'overhand_session';
export const sessionCookie = async () => (await cookies()).get(COOKIE)?.value;
/** For pages: the signed-in user, or off to the sign-in page. */
export async function enter(): Promise<{ user: string; base: string }> {
  const s = await readSession(await sessionCookie()); if (!s) redirect(`${adminPath()}/sign-in`); return { user: s.user, base: adminPath() };
}
/** A change may only come from a page of this website. Browsers always send Origin with a POST. */
export function sameSite(h: Headers): boolean {
  const o = h.get('origin'), host = h.get('x-forwarded-host')?.split(',')[0].trim() || h.get('host'), from = h.get('sec-fetch-site');
  if (!o || !host || (from && from !== 'same-origin')) return false; try { return new URL(o).host === host; } catch { return false; }
}
/** For actions and handlers that change something: the user name, or null. */
export async function allow(): Promise<string | null> {
  const h = await headers(); if (h.get(DOOR) !== '1' || !sameSite(h)) return null; return (await readSession(await sessionCookie()))?.user ?? null;
}
/** For downloads. */
export async function allowRead(): Promise<string | null> { return (await headers()).get(DOOR) === '1' ? (await readSession(await sessionCookie()))?.user ?? null : null; }
/** The address of the visitor. The last entry is the one our own host added, the first can be made up. */
export async function address(): Promise<string> { const h = await headers(); return (process.env.VERCEL && h.get('x-real-ip')) || h.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local'; }
/** The public pages, the sitemap and the search list show a change on the next visit. */
export function refresh() { revalidatePath('/', 'layout'); revalidatePath('/sitemap.xml'); revalidatePath('/search.json'); }
