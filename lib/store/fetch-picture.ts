// Downloads a picture from the web for the importer. Only https, only public addresses, only pictures, with limits on size and time. Server only.
import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import { request } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { LIMITS } from './rules.ts';

const closed = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) closed.addSubnet(a, n, 'ipv4');
// for IPv6 only the public range 2000::/3 is open, without the parts that can carry an IPv4 address or are for examples
const open6 = new BlockList(); open6.addSubnet('2000::', 3, 'ipv6');
for (const [a, n] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) closed.addSubnet(a, n, 'ipv6');
/** true for an address on the public internet */
export const isPublicAddress = (ip: string): boolean => { const k = isIP(ip); return k === 4 ? !closed.check(ip, 'ipv4') : k === 6 ? !ip.includes('%') && open6.check(ip, 'ipv6') && !closed.check(ip, 'ipv6') : false; };

/** what is wrong with a link before anything is downloaded, or null */
export function linkProblem(link: string): string | null {
  let u: URL; try { u = new URL(link); } catch { return 'It is not a full web address.'; }
  if (u.protocol !== 'https:') return 'Only https links can be used.';
  if (u.username || u.password) return 'A link cannot hold a user name or password.';
  if (u.port && u.port !== '443') return 'A link cannot use another port.';
  const host = u.hostname.replace(/^\[|\]$/g, ''); if (isIP(host) ? !isPublicAddress(host) : !host.includes('.') || /\.(local|localhost|internal|lan|home|arpa|test|invalid|onion)\.?$/i.test(host)) return 'It points to a private network.';
  return null;
}
type Got = { ok: true; bytes: Buffer } | { ok: false; message: string };
const PRIVATE = 'EPRIVATE';

/** One request. The name is looked up here and the connection goes to exactly that address, so it cannot change between the check and the download. */
function once(link: string, ms: number): Promise<Got | { to: string }> {
  return new Promise(res => {
    let over = false; const end = (v: Got | { to: string }) => { if (over) return; over = true; clearTimeout(clock); req.destroy(); res(v); }, u = new URL(link);
    const clock = setTimeout(() => end({ ok: false, message: 'The other website took too long.' }), ms);
    const req = request(u, {
      method: 'GET', agent: false, headers: { Accept: 'image/webp,image/png,image/jpeg', 'User-Agent': 'picture-import/1.0' },
      lookup: (host, o, done) => dnsLookup(host, { all: true, family: (o as { family?: number }).family }, (e, list: LookupAddress[]) => {
        if (e) return done(e, '', 4); if (!list.length || list.some(a => !isPublicAddress(a.address))) return done(Object.assign(new Error(PRIVATE), { code: PRIVATE }), '', 4);
        if ((o as { all?: boolean }).all) (done as unknown as (e: null, l: LookupAddress[]) => void)(null, list); else done(null, list[0].address, list[0].family);
      }),
    }, r => {
      const s = r.statusCode ?? 0, type = String(r.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (s >= 300 && s < 400 && r.headers.location) { try { end({ to: new URL(r.headers.location, u).href }); } catch { end({ ok: false, message: 'The link leads nowhere.' }); } return; }
      if (s !== 200) return end({ ok: false, message: s === 404 ? 'There is nothing at this address (404).' : `The other website answered ${s}.` });
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/octet-stream', 'binary/octet-stream'].includes(type)) return end({ ok: false, message: `It is ${type || 'something unknown'} and not a JPG, PNG or WebP picture. Use the address of the picture itself.` });
      if (Number(r.headers['content-length'] ?? 0) > LIMITS.pictureBytes) return end({ ok: false, message: 'It is larger than 8 MB.' });
      const list: Buffer[] = []; let n = 0;
      r.on('data', (d: Buffer) => { n += d.length; if (n > LIMITS.pictureBytes) end({ ok: false, message: 'It is larger than 8 MB.' }); else list.push(d); });
      r.on('end', () => end({ ok: true, bytes: Buffer.concat(list) })); r.on('error', () => end({ ok: false, message: 'The download stopped half way.' }));
    });
    req.on('error', (e: NodeJS.ErrnoException) => end({ ok: false, message: e.code === PRIVATE ? 'It points to a private network.' : e.code === 'ENOTFOUND' ? 'There is no website with this name.' : 'The other website could not be reached.' })); req.end();
  });
}
export async function fetchPicture(link: string): Promise<Got> {
  for (let at = link, i = 0; i < 4; i++) {
    const bad = linkProblem(at); if (bad) return { ok: false, message: bad }; const r = await once(at, 12_000); if ('to' in r) { at = r.to; continue; } if (!r.ok) return r;
    const b = r.bytes, real = (b[0] === 0xff && b[1] === 0xd8) || b.toString('latin1', 1, 4) === 'PNG' || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');
    return real ? r : { ok: false, message: 'The file is not a JPG, PNG or WebP picture.' };
  }
  return { ok: false, message: 'The link sends us on too many times.' };
}
