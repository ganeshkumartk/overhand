// The public address of the admin. Read by proxy.api.ts and by the pages behind it.
export const INSIDE = '/backroom';
/** set by the proxy on requests that came through the public address, and taken off all others */
export const DOOR = 'x-overhand-door';
export function adminPath(): string {
  const p = (process.env.ADMIN_PATH ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  return /^[a-z0-9][a-z0-9-]{2,60}$/.test(p) && p !== 'admin' && p !== 'api' ? `/${p}` : '/packing-room';
}
