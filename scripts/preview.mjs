// npm run preview
// Makes a static copy of the site in preview/ that runs from any folder or sub-address, for sharing before there is a domain.
// It is the same Next.js build. Only absolute addresses are made relative, and links load the page file directly.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

if (!process.argv.includes('--keep')) execSync('npx next build', { stdio: 'inherit', env: { ...process.env, PREVIEW: '1', NEXT_PUBLIC_PREVIEW: '1' } });
const from = '.next-preview', to = 'preview'; rmSync(to, { recursive: true, force: true });
const files = readdirSync(from, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(from.length + 1));
const wanted = f => f === 'search.json' || (!/^img\/(?!hero).*-(240|480|1600)\.webp$/.test(f) && !/\.txt$|_buildManifest|_ssgManifest|_clientMiddleware|\.map$|\.webmanifest$|robots|sitemap|^404|_not-found|^_next\/static\/media\/.*svg|^trace|^cache|^server|^types|^build|^diagnostics|\.json$|^BUILD_ID|^package/.test(f) && /\.(html|js|css|woff2|webp|jpg|png|svg|glb|hdr)$/.test(f));
const inSet = `p=>p.replace(/^\\/gifts\\/([a-z0-9-]+)$/,(_,g)=>'/gifts/set-'+[...g].reduce((n,c)=>n+c.charCodeAt(0),0)%20+'#'+g)`; // the same sum as lib/gift-set.ts
const boot = root => `<script>window.__root='${root}';globalThis.TURBOPACK_CHUNK_BASE_PATH='${root}/built/';(()=>{const f=window.fetch;window.fetch=(u,o)=>(p=>p.protocol[0]==='h'&&p.origin===location.origin&&(p.searchParams.has('_rsc')||!/\\.\\w+$/.test(p.pathname)))(new URL(u&&u.url||u,location))?Promise.resolve(new Response('',{status:404})):f(u,o);addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||a.target)return;let h=a.getAttribute('href');if(/^(https?:|mailto:|tel:)/.test(h)||h[0]==='#')return;if(h[0]==='/'){h=(${inSet})(h);const m=h.match(/^\\/([^?#]*)(.*)$/);h=window.__root+'/'+(m[1]||'index')+'.html'+m[2]}e.preventDefault();e.stopImmediatePropagation();location.href=h},true)})()</script>`;
const link = (root, q) => { const p = eval(inSet)(q); const m = p.match(/^\/([^?#]*)(.*)$/); return `${root}/${m[1] || 'index'}.html${m[2]}`; };
const text = files.filter(f => /\.html$|^search\.json$/.test(f)).map(f => readFileSync(join(from, f), 'utf8')).join(''), shown = f => !f.startsWith('img/') || text.includes(f.slice(4).replace(/-\d+\.webp$/, ''));
const unpack = `(()=>{const f=window.fetch;window.fetch=(u,o)=>{const p=new URL(u&&u.url||u,location);return p.protocol[0]==='h'&&/\\.(glb|hdr)$/.test(p.pathname)?f(p.href+'.json').then(r=>r.ok?r.json().then(t=>new Response(Uint8Array.from(atob(t),c=>c.charCodeAt(0)))):r):f(u,o)}})();\n`;
let n = 0;
for (const f of files.filter(f => wanted(f) && shown(f))) {
  const out = join(to, f.replace(/^_next/, 'built')); // names that start with _ are reserved on some hosts
  mkdirSync(dirname(out), { recursive: true }); n++;
  // Some hosts hand .glb and .hdr files only to signed-in visitors, so the copy carries them as text and turns them back on arrival.
  if (/\.(glb|hdr)$/.test(f)) { writeFileSync(`${out}.json`, JSON.stringify(readFileSync(join(from, f)).toString('base64'))); continue; }
  if (/turbopack-[^/]*\.js$/.test(f)) { writeFileSync(out, unpack + readFileSync(join(from, f), 'utf8')); continue; }
  if (!f.endsWith('.html')) { cpSync(join(from, f), out); continue; }
  const root = f.includes('/') ? '..' : '.'; let h = readFileSync(join(from, f), 'utf8').replaceAll('/_next/', `${root}/built/`);
  h = h.split(/(<script[\s\S]*?<\/script>)/).map(s => s.startsWith('<script') ? s : s.replaceAll('url(/', `url(${root}/`)
    .replace(/ (src|srcSet|srcset|imageSrcSet|imagesrcset|href)="([^"]*)"/g, (all, k, v) => /srcset/i.test(k) ? ` ${k}="${v.replace(/(^|, )\//g, `$1${root}/`)}"` : !v.startsWith('/') ? all : / /.test(v) || /\.\w{2,5}(\?|$)/.test(v) ? ` ${k}="${root}${v}"` : k === 'href' ? ` href="${link(root, v)}"` : ` ${k}="${root}${v}"`)).join('');
  h = h.replace(/<link rel="manifest"[^>]*>/, '').replace(/<head>/, `<head>${boot(root)}`).replace(/<link rel="canonical" href="[^"]*"\/>/, '').replace(/(<title>[^<]*<\/title>)/, (t) => `${t}<meta name="claude:search" content="${f === 'index.html' ? 'A corporate gifting website. The opening screen is a wooden cabinet with 24 drawers, one for each category, and a drawer slides open under the pointer. Visitors set how many people and what budget, try a logo on product photographs, personalise handmade pieces in a 3D studio and see prices by quantity. Duck-egg blue, dark walnut and marigold. Also: online store, gift shop, product configurator.' : 'One page of a corporate gifting website with everyday goods and handmade originals. Visitors compare gifts and prices by quantity, try a logo on a product and build an estimate. Duck-egg blue, dark walnut and marigold. Also: online store page.'}">`);
  writeFileSync(out, h);
}
console.log(n, 'files in preview/');
