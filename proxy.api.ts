import { NextResponse, type NextRequest } from 'next/server';
import { adminPath, DOOR, INSIDE } from './lib/store/admin-path';

/**
 * Gives the admin its public address (ADMIN_PATH, "packing-room" if nothing is set) and hides the folder it lives in.
 * This is only the door sign. Every page, action and handler behind it checks the session itself.
 */
export function proxy(req: NextRequest) {
  let path = req.nextUrl.pathname; try { path = decodeURIComponent(path); } catch { /* keep it as it came */ }
  const door = adminPath(), under = (base: string) => path === base || path.startsWith(`${base}/`), headers = new Headers(req.headers);
  if (under(door)) {
    headers.set(DOOR, '1'); const to = req.nextUrl.clone(); to.pathname = INSIDE + path.slice(door.length);
    const res = NextResponse.rewrite(to, { request: { headers } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow'); res.headers.set('Cache-Control', 'private, no-store'); res.headers.set('Referrer-Policy', 'same-origin'); res.headers.set('X-Frame-Options', 'DENY'); return res;
  }
  if (under(INSIDE)) { const to = req.nextUrl.clone(); to.pathname = '/not/a/page'; return NextResponse.rewrite(to); }
  if (headers.has(DOOR)) { headers.delete(DOOR); return NextResponse.next({ request: { headers } }); }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/|img/|models/|uploads/).*)'] };
