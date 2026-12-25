'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminPath, DOOR } from '@/lib/store/admin-path';
import { changePassword, endSession, SESSION_HOURS, signIn } from '@/lib/store/auth';
import * as store from '@/lib/store';
import type { Brief } from '@/lib/store/types';
import { headers } from 'next/headers';
import { address, allow, COOKIE, refresh, sameSite, sessionCookie } from './guard';

type Saved<T> = store.Saved<T>;
/** Checks the session, does the work, refreshes the public pages. Every action below goes through here. */
async function act<T>(work: (who: string) => Promise<Saved<T>>, show = true): Promise<Saved<T>> {
  try {
    const who = await allow(); if (!who) return { ok: false, problems: [{ field: '', message: 'You are signed out. Sign in again in another tab and then repeat this. Nothing was saved.' }] };
    const r = await work(who); if (r.ok && show) refresh(); return r;
  } catch (e) { console.error('[backroom]', e); return { ok: false, problems: [{ field: '', message: 'The database did not answer, so nothing was saved. Try again in a minute. If it stays like this, see data/README.md.' }] }; }
}
const texts = (v: unknown, most = 5000): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, most) : []);
const text = (v: unknown) => (typeof v === 'string' ? v : ''), old = (v: unknown) => (typeof v === 'string' && v ? v : null);

export async function signInAction(_: { message: string }, form: FormData): Promise<{ message: string }> {
  const h = await headers(); if (h.get(DOOR) !== '1' || !sameSite(h)) return { message: 'This request did not come from this page. Reload and try again.' };
  let r; try { r = await signIn(text(form.get('user')), text(form.get('password')), await address()); } catch (e) { console.error('[backroom]', e); return { message: 'The database did not open, so nobody can sign in. See data/README.md.' }; }
  if (!r.ok) return { message: r.message };
  (await cookies()).set(COOKIE, r.cookie, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: adminPath(), maxAge: SESSION_HOURS * 3600 });
  redirect(adminPath());
}
export async function signOutAction() {
  if (await allow()) await endSession(await sessionCookie()); (await cookies()).set(COOKIE, '', { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: adminPath(), maxAge: 0 }); redirect(`${adminPath()}/sign-in`);
}

export async function saveProductAction(v: unknown, was: string | null, seen?: number) { return act(w => store.saveProduct(w, v, old(was), typeof seen === 'number' ? seen : undefined)); }
export async function savePricesAction(slug: string, prices: unknown, seen: string) { return act(w => store.savePrices(w, text(slug), prices, text(seen))); }
export async function updateProductsAction(slugs: string[], change: { active?: boolean; category?: string }) {
  return act(w => store.updateProducts(w, texts(slugs), { ...(typeof change?.active === 'boolean' ? { active: change.active } : {}), ...(typeof change?.category === 'string' ? { category: change.category } : {}) }));
}
export async function shiftPricesAction(seen: Record<string, string>, percent: number, nearest: number) { return act(w => store.shiftMany(w, Object.fromEntries(Object.entries(seen ?? {}).filter(([, v]) => typeof v === 'string')), Number(percent), Number(nearest))); }
export async function deleteProductsAction(slugs: string[]) { return act(w => store.deleteProducts(w, texts(slugs))); }
export async function saveCategoryAction(v: unknown, was: string | null) { return act(w => store.saveCategory(w, v, old(was))); }
export async function orderCategoriesAction(slugs: string[]) { return act(w => store.orderCategories(w, texts(slugs))); }
export async function deleteCategoryAction(slug: string, moveTo: string | null) { return act(w => store.deleteCategory(w, text(slug), old(moveTo))); }
export async function saveBoxAction(v: unknown, was: string | null) { return act(w => store.saveBox(w, v, old(was))); }
export async function deleteBoxAction(slug: string) { return act(w => store.deleteBox(w, text(slug))); }
export async function saveSettingsAction(v: unknown) { return act(w => store.saveSettings(w, v)); }
export async function refreshAction() { return act(async () => ({ ok: true as const, value: undefined })); }
export async function changePasswordAction(now: string, next: string) {
  return act<undefined>(async () => { const r = await changePassword(text(now), text(next), await sessionCookie()); return r.ok ? { ok: true, value: undefined } : { ok: false, problems: [r] }; }, false);
}
export async function briefChangeAction(id: string, c: { status?: Brief['status']; offer?: unknown; say?: string }) {
  return act(w => store.changeBrief(w, text(id), { ...(typeof c?.status === 'string' && { status: c.status as Brief['status'] }), ...(c?.offer !== undefined && { offer: c.offer }), ...(typeof c?.say === 'string' && { say: c.say }) }), false);
}
export async function deleteBriefAction(id: string) { return act(w => store.deleteBrief(w, text(id)), false); }
