import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'overhand-')); process.env.OVERHAND_DATA_DIR = dir; delete process.env.TURSO_DATABASE_URL;
const { readPrices, pricesCell, readColours, readSpec, specCell, readList, listCell, shiftPrices } = await import('../lib/store/cells.ts');
const { readCsv, writeCsv, guard, unguard, decode } = await import('../lib/store/csv.ts');
const V = await import('../lib/store/validate.ts'), S = await import('../lib/store/sheet.ts'), P = await import('../lib/store/password.ts');
const { isPublicAddress, linkProblem } = await import('../lib/store/fetch-picture.ts'), { readSeed } = await import('../lib/store/seed.ts'), { readGlb } = await import('../lib/store/files.ts');
const store = await import('../lib/store/index.ts'), { closeStore } = await import('../lib/store/db.ts'), A = await import('../lib/store/auth.ts');
after(async () => { await closeStore(); rmSync(dir, { recursive: true, force: true }); });

const mug = { slug: 'test-mug', name: 'Test mug', category: 'mugs', range: 'everyday', blurb: 'A mug.', body: '', prices: [[50, 120], [100, 105]], days: 7, images: ['ceramic-mug'], model: '', colours: [['Black', '#222']], marks: ['uv print'], spec: { Size: '300 ml' }, tags: ['desk'], active: true };
const wrong = (v, field) => { const c = V.checkProduct({ ...mug, ...v }); assert.equal(c.ok, false, JSON.stringify(v)); assert.ok(c.problems.some(p => p.field === field), JSON.stringify(c.problems)); return c.problems[0].message; };
const cat = () => { const s = readSeed(); return { categories: s.categories, products: s.products, boxes: s.boxes, settings: s.settings }; };
const bytes = s => new TextEncoder().encode(s), source = (s, name = 'a.csv') => { const r = S.readSource(bytes(s), name); assert.ok(r.ok, r.error); return r.value; };

test('prices are read and written', () => {
  assert.deepEqual(readPrices('50:120 | 100:105|500:92').value, [[50, 120], [100, 105], [500, 92]]);
  assert.deepEqual(readPrices(' 1,000 : ₹1,05,000.50 ').value, [[1000, 105000.5]]);
  assert.equal(pricesCell([[50, 120], [100, 105]]), '50:120 | 100:105');
  for (const s of ['50', '50:abc', '50:1:2', 'x:20', '50:-3']) assert.equal(readPrices(s).ok, false, s);
  assert.deepEqual(readPrices('100:45 |').value, [[100, 45]]);
});
test('a percentage change rounds and never makes a bigger order dearer', () => {
  assert.deepEqual(shiftPrices([[10, 380], [100, 320]], 10), [[10, 418], [100, 352]]);
  assert.deepEqual(shiftPrices([[10, 383], [100, 321]], -10, 5), [[10, 345], [100, 290]]);
  for (let pc = -90; pc < 200; pc += 7) for (const n of [1, 5, 10]) assert.equal(V.pricesProblem(shiftPrices([[10, 99], [50, 97.5], [100, 97]], pc, n)), null);
});
test('colours, facts and lists survive bars, colons and backslashes', () => {
  assert.deepEqual(readColours('Black #222222 | Off white #FFF').value, [['Black', '#222222'], ['Off white', '#ffffff']]); assert.equal(readColours('Black').ok, false);
  const spec = { 'Size: outer': '20 x 30 | cm', Path: 'a\\b', Time: '10:30' }; assert.deepEqual(readSpec(specCell(spec)).value, spec);
  assert.deepEqual(readList(listCell(['a|b', 'c'])), ['a|b', 'c']);
});
test('a product is checked strictly', () => {
  assert.ok(V.checkProduct(mug).ok); assert.equal(V.checkProduct(mug).value.colours[0][1], '#222222');
  wrong({ slug: 'Bad Slug' }, 'slug'); wrong({ name: '  ' }, 'name'); wrong({ range: 'luxury' }, 'range'); wrong({ days: 1.5 }, 'days'); wrong({ active: 'yes' }, 'active');
  wrong({ prices: [] }, 'prices'); assert.ok(V.checkProduct({ ...mug, prices: [], active: false }).ok);
  assert.match(wrong({ prices: [[50, 100], [100, 120]] }, 'prices'), /higher than at 50/); wrong({ prices: [[50, 100], [50, 90]] }, 'prices'); wrong({ prices: [[0, 100]] }, 'prices'); wrong({ prices: [['50', 100]] }, 'prices');
  wrong({ images: ['javascript:alert(1)'] }, 'images'); wrong({ images: ['https://evil.example/x.webp'] }, 'images'); wrong({ images: ['/uploads/../x.webp'] }, 'images'); wrong({ model: 'https://evil.example/a.glb' }, 'model');
  wrong({ marks: ['tattoo'] }, 'marks'); wrong({ colours: [['Black', 'black']] }, 'colours'); wrong({ spec: { Size: '' } }, 'spec'); wrong({ range: 'original' }, 'shelf'); wrong({ fit: { team: 11 } }, 'fit');
  assert.equal(V.checkProduct(null).ok, false); assert.equal(V.checkProduct([]).ok, false);
  assert.equal(V.checkProduct({ ...mug, name: ' A\u0000 \n B ', extra: 1 }).value.name, 'A B'); assert.ok(!('extra' in V.checkProduct({ ...mug, extra: 1 }).value));
});
test('categories, boxes, settings and briefs are checked', () => {
  assert.ok(V.checkCategory({ slug: 'a', name: 'A', line: '', order: 1, image: '', drawer: '', active: true }).ok); assert.equal(V.checkCategory({ slug: 'a', name: '', order: 0, active: 1 }).problems.length, 3);
  const c = cat(); assert.ok(V.checkSettings(c.settings).ok); assert.equal(V.checkSettings({ ...c.settings, email: 'nope' }).ok, false); assert.equal(V.checkSettings({ ...c.settings, boxPrice: '' }).ok, false);
  for (const b of c.boxes) assert.deepEqual(V.boxFits(b, c.products), [], b.slug); assert.equal(V.boxFits({ ...c.boxes[0], items: [...c.boxes[0].items].reverse() }, c.products).length, 2);
  assert.ok(V.checkBrief({ name: 'A', company: 'B', email: 'a@b.in' }).ok); assert.equal(V.checkBrief({ name: 'A', company: 'B', email: 'a b' }).ok, false);
});
test('every seed file passes', () => { const s = readSeed(); assert.deepEqual(s.skipped, []); assert.ok(s.products.length >= 36 && s.categories.length >= 20 && s.settings); });

test('CSV reads quotes, commas, new lines, marks and other separators', () => {
  const t = readCsv('\ufeffa,b,c\r\n"x, y","He said ""hi""","line 1\nline 2"\r\n\r\n1,2,3').table;
  assert.deepEqual(t.head, ['a', 'b', 'c']); assert.deepEqual(t.rows, [{ row: 2, cells: ['x, y', 'He said "hi"', 'line 1\nline 2'] }, { row: 4, cells: ['1', '2', '3'] }]);
  assert.deepEqual(readCsv('a;b\n1,5;2').table.rows[0].cells, ['1,5', '2']); assert.deepEqual(readCsv('a\tb\n1\t2').table.rows[0].cells, ['1', '2']);
  assert.match(readCsv('a,b\n"x,1\n2,3').error, /row 2/); assert.equal(readCsv('').ok, false);
  assert.equal(decode(new Uint8Array([0x93, 0x41, 0xe9])), '“Aé'); assert.equal(decode(new Uint8Array([0xff, 0xfe, 0x41, 0, 0x42, 0])), 'AB');
});
test('formulas are made safe and come back unchanged', () => {
  for (const s of ['=1+1', '+91 80', '-5', '@x', "'=x", "' =x", "''-x", "'plain", 'plain', '', ' =x']) { assert.equal(unguard(guard(s)), s, s); assert.ok(!/^\s*[=+\-@]/.test(guard(s)), s); }
  const rows = [['a', 'b'], ['=HYPERLINK("http://x","y")', 'one, "two"\nthree']]; assert.deepEqual(readCsv(writeCsv(rows)).table.rows[0].cells, rows[1]); assert.ok(writeCsv(rows).includes(`"'=HYPERLINK`));
});

test('export then import changes nothing', () => {
  const c = cat(); c.products.push(V.checkProduct({ ...mug, name: '=Mug, "large"', body: 'One\n\nTwo, three', spec: { 'A:b': 'c|d' }, tags: [], prices: [[10, 38]], fit: { board: 2, team: 1 } }).value);
  for (const [name, text] of [['p.csv', S.productsCsv(c.products)], ['c.csv', S.categoriesCsv(c.categories)], ['all.json', S.catalogueJson(c)]]) {
    const p = S.planImport(c, source(text, name), { mode: 'all' }), n = p.products.same + p.categories.same;
    assert.deepEqual([p.products.fresh, p.products.changed, p.products.wrong, p.categories.fresh, p.categories.changed, p.categories.wrong], [[], [], [], [], [], []], name);
    assert.equal(n, name === 'p.csv' ? c.products.length : name === 'c.csv' ? c.categories.length : c.products.length + c.categories.length);
  }
  assert.ok(S.productsCsv(c.products).includes('10:38 |'), 'one price ends with a bar, or Excel makes it a time');
});
test('import sorts rows into new, changed, same and wrong', () => {
  const c = cat(), a = c.products[0], b = c.products[1];
  const p = S.planImport(c, source(`slug,name,category,prices,days,notes\n${a.slug},${a.name},${a.category},"${pricesCell(a.prices)}",${a.days},x\n${b.slug},${b.name},${b.category},10:999,${b.days},\nnew-pen,New pen,Pens and pencils,100:12 | 500:9,5,\nbad-pen,Bad pen,pen,100:12,5,\nbad-two,Bad two,pens,100:12 | 500:19,x,\nnew-pen,Again,pens,100:12,5,\n,,pens,100:12,5,`), { mode: 'all' });
  assert.equal(p.products.same, 1); assert.deepEqual(p.products.changed.map(x => [x.row, x.changes]), [[3, [{ field: 'prices', from: pricesCell(b.prices), to: '10:999 |' }]]]);
  assert.deepEqual(p.products.fresh.map(x => [x.row, x.value.slug, x.value.category, x.value.active]), [[4, 'new-pen', 'pens', true]]);
  assert.deepEqual(p.products.wrong.map(w => [w.row, w.column]), [[5, 'category'], [6, 'prices'], [6, 'days'], [7, 'slug'], [8, 'name']]); assert.match(p.products.wrong[0].reason, /Did you mean "pens"/); assert.match(p.notes[0], /notes/);
  assert.equal(p.products.changed[0].value.body, b.body, 'a missing column leaves the old value');
});
test('wrong rows can be taken out, fixed and sent again', () => {
  const c = cat(), src = source('name,category,prices,days\n"Cup, small",mugz,50:80,5\nGood cup,mugs,50:80,5'), plan = S.planImport(c, src, { mode: 'all' }), f = S.wrongFile(src, plan);
  assert.equal(f.name, 'rows-to-fix.csv'); const t = readCsv(f.text).table; assert.deepEqual(t.head, ['name', 'category', 'prices', 'days', 'reason']); assert.equal(t.rows.length, 1);
  const again = S.planImport(c, source(f.text.replace(',mugz,', ',mugs,')), { mode: 'all' }); assert.equal(again.products.fresh[0].value.slug, 'cup-small'); assert.deepEqual(again.notes, []);
});
test('only prices mode touches nothing else', () => {
  const c = cat(), a = c.products[0], p = S.planImport(c, source(`slug,name,prices\n${a.slug},Other name,10:500\nnobody,X,10:5`), { mode: 'prices' });
  assert.equal(p.products.changed[0].value.name, a.name); assert.deepEqual(p.products.changed[0].value.prices, [[10, 500]]); assert.deepEqual(p.products.wrong.map(w => w.column), ['slug']);
});
test('picture links wait for a download', () => {
  const c = cat(), url = 'https://example.com/a.jpg', src = source(`name,category,prices,days,images\nLinked,mugs,50:80,5,${url} | ceramic-mug\nPlain,mugs,50:80,5,http://example.com/a.jpg`);
  const p = S.planImport(c, src, { mode: 'all' }); assert.deepEqual(p.links, [url]); assert.match(p.products.wrong[0].reason, /Only https/);
  assert.deepEqual(S.planImport(c, src, { mode: 'all', final: true, saved: { [url]: '/uploads/a-1_10x10.webp' } }).products.fresh[0].value.images, ['/uploads/a-1_10x10.webp', 'ceramic-mug']);
  assert.match(S.planImport(c, src, { mode: 'all', final: true, failed: { [url]: 'Gone.' } }).products.wrong[0].reason, /Gone/);
});
test('private addresses are closed', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::', 'fc00::1', 'fe80::1', '::ffff:10.0.0.1', '::ffff:7f00:1', '64:ff9b::a00:1', '2002:a00:1::', '2001:db8::1']) assert.equal(isPublicAddress(ip), false, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700::1111']) assert.equal(isPublicAddress(ip), true, ip);
  for (const u of ['http://example.com/a.jpg', 'https://localhost/a.jpg', 'https://127.0.0.1/a', 'https://2130706433/a', 'https://0x7f.1/a', 'https://[::1]/a', 'https://a:b@example.com/', 'https://example.com:8443/a', 'https://printer.local/a', 'ftp://example.com']) assert.ok(linkProblem(u), u);
  assert.equal(linkProblem('https://example.com/a.jpg'), null);
});
test('a GLB is looked at before it is kept', () => {
  assert.equal(readGlb(Buffer.from('hello, I am a text file')).ok, false); const b = readFileSync(new URL('../public/models/box.glb', import.meta.url)); assert.ok(readGlb(b).ok); assert.equal(readGlb(b.subarray(0, b.length - 10)).ok, false);
});

test('passwords and session cookies', async () => {
  const h = await P.hashPassword('three plain words'); assert.ok(!h.includes('$') && P.isHash(h)); assert.notEqual(h, await P.hashPassword('three plain words'));
  assert.ok(await P.verifyPassword('three plain words', h)); assert.ok(!(await P.verifyPassword('three plain word', h))); assert.ok(!(await P.verifyPassword('', h))); assert.ok(!(await P.verifyPassword('x', 'scrypt:1:1:1:a:b')));
  const s = 'a'.repeat(40), id = P.newId(), c = P.sealSession(id, Date.now() + 1000, s); assert.equal(P.openSession(c, s), id); assert.equal(P.openSession(c, 'b'.repeat(40)), null); assert.equal(P.openSession(c.slice(0, -2) + 'xx', s), null); assert.equal(P.openSession(c, s, Date.now() + 2000), null); assert.equal(P.openSession(undefined, s), null);
  assert.equal(P.openSession(c.replace(/\.(\d+)\./, (_, n) => `.${+n + 9e6}.`), s), null, 'the end time is signed'); assert.ok(P.weakPassword('short')); assert.equal(P.weakPassword('three plain words'), null);
});
test('admin-create writes a hash that opens, keeps other lines and has no default', async () => {
  const env = join(dir, 'env'), run = (...a) => spawnSync(process.execPath, ['scripts/admin-create.mjs', ...a], { env: { ...process.env, OVERHAND_ENV_FILE: env }, encoding: 'utf8', cwd: new URL('..', import.meta.url) });
  assert.equal(run().status, 1); assert.equal(run('gita', 'short').status, 1); (await import('node:fs')).writeFileSync(env, 'KEEP=1\nADMIN_USER=old\n'); assert.equal(run('gita', 'three plain words').status, 0);
  const v = Object.fromEntries(readFileSync(env, 'utf8').split('\n').filter(Boolean).map(l => l.split(/=(.*)/s))); assert.equal(v.KEEP, '1'); assert.equal(v.ADMIN_USER, 'gita'); assert.ok(v.SESSION_SECRET.length >= 32); assert.ok(await P.verifyPassword('three plain words', v.ADMIN_PASSWORD_HASH));
});

test('the store fills itself, saves and notices a clash', async () => {
  const c = await store.readCatalogue(); assert.equal(c.products.length, cat().products.length); const a = c.products[0], at = (await store.getTimes('product'))[a.slug];
  const s = await store.saveProduct('gita', { ...a, name: 'Renamed' }, a.slug, at); assert.ok(s.ok); assert.equal((await store.getProduct(a.slug)).name, 'Renamed'); assert.equal((await store.readCatalogue()).products[0].slug, a.slug, 'keeps its place');
  if (s.value.updatedAt !== at) assert.equal((await store.saveProduct('gita', a, a.slug, at)).ok, false);
  assert.equal((await store.savePrices('gita', a.slug, [[10, 5], [20, 9]])).ok, false); assert.ok((await store.savePrices('gita', a.slug, [[10, 500]])).ok); assert.equal((await store.savePrices('gita', a.slug, [[10, 400]], '10:380')).ok, false);
  const box = c.boxes[0], piece = box.items[0]; assert.equal((await store.deleteProducts('gita', [piece])).ok, false);
  const p = c.products.find(x => x.slug === piece); assert.ok((await store.saveProduct('gita', { ...p, slug: 'new-address' }, piece)).ok); assert.equal((await store.readCatalogue()).boxes[0].items[0], 'new-address', 'a box follows a new address');
  const full = c.categories.find(x => c.products.some(y => y.category === x.slug)), other = c.categories.find(x => x !== full); assert.equal((await store.deleteCategory('gita', full.slug, null)).ok, false); assert.ok((await store.deleteCategory('gita', full.slug, other.slug)).ok); assert.ok(!(await store.readCatalogue()).products.some(x => x.category === full.slug));
  assert.ok((await store.getLog()).length >= 4);
  const b = await store.addBrief({ name: 'A', company: 'B', email: 'a@b.in', note: 'x' }); assert.ok(b.ok); assert.equal((await store.changeBrief('gita', b.value.id, { status: 'pricing' })).value.status, 'pricing'); assert.equal((await store.listBriefs()).length, 1);
});
test('wrong passwords lock the door for one address and not for another', async () => {
  assert.equal((await A.signIn('gita', 'three plain words', '1.1.1.1')).ok, false, 'nobody enters before it is set up');
  Object.assign(process.env, { ADMIN_USER: 'gita', ADMIN_PASSWORD_HASH: await P.hashPassword('three plain words'), SESSION_SECRET: 's'.repeat(40) });
  const good = await A.signIn('Gita', 'three plain words', '9.9.9.9'); assert.ok(good.ok); assert.equal((await A.readSession(good.cookie)).user, 'gita');
  const tries = await Promise.all(Array.from({ length: 8 }, () => A.signIn('gita', 'wrong password', '1.1.1.1'))); assert.equal(tries.filter(t => /Too many/.test(t.message)).length, 3, 'tries at the same moment are counted too');
  assert.match((await A.signIn('gita', 'three plain words', '1.1.1.1')).message, /Too many/); assert.ok((await A.signIn('gita', 'three plain words', '2.2.2.2')).ok);
  assert.equal((await A.changePassword('nope', 'four other plain words', good.cookie)).ok, false); assert.ok((await A.changePassword('three plain words', 'four other plain words', good.cookie)).ok);
  assert.ok(await A.readSession(good.cookie)); assert.equal((await A.signIn('gita', 'three plain words', '3.3.3.3')).ok, false); assert.ok((await A.signIn('gita', 'four other plain words', '3.3.3.3')).ok);
  await A.endSession(good.cookie); assert.equal(await A.readSession(good.cookie), null);
});

test('an enquiry keeps the choices, takes a quote and can be approved only with its key', async () => {
  const made = await store.addBrief({ name: 'A', company: 'B', email: 'a@b.in', wish: { people: 40, budget: 900, ship: 'homes', cloth: 'Indigo', logo: true, by: '2027-01-10', junk: 1 } });
  assert.ok(made.ok); const { id, key } = made.value; assert.equal(made.value.wish.people, 40); assert.equal(made.value.wish.junk, undefined);
  assert.equal(await store.senderBrief(id, '0'.repeat(32)), null);
  assert.equal((await store.senderBrief(id, key, { approve: true })).status, 'new');
  const q = await store.changeBrief('gita', id, { offer: { each: 850, people: 40, extras: 1200, validTill: '2027-01-05', arriveBy: '', note: '' } });
  assert.equal(q.value.status, 'quoted');
  const after = await store.senderBrief(id, key, { approve: true, say: 'Looks good' }); assert.equal(after.status, 'approved'); assert.equal(after.thread[0].from, 'client');
  assert.equal((await store.changeBrief('gita', id, { offer: { each: 0 } })).ok, false);
});
