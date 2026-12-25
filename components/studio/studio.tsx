'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { SHELVES } from '@/lib/brand';
import type { Card } from '@/lib/data';
import { addLine } from '@/lib/list';
import { setNeed, useNeed } from '@/lib/need';
import { inr, makeDays, priceAt, quote, setupFee, smallest } from '@/lib/price';
import type { Studio as Engine, BoxLook } from '@/lib/studio/engine';
import { CLOTHS, LININGS, ROPES, TECHNIQUES, TONES, type Technique } from '@/lib/studio/tones';
import type { GiftBox, Mark, Shelf } from '@/lib/store/types';
import { Stepper } from '../buy';
import { useShop } from '../shop-context';
import { Button, ButtonLink, chip } from '../ui';

type Mode = 'piece' | 'box' | 'own';
const WAYS: Record<Mark, Technique[]> = { 'laser engraving': ['engrave'], 'pressed in clay': ['deboss'], deboss: ['deboss'], foil: ['gold', 'silver'], 'paper band': ['print'], 'woven label': ['print'], 'screen print': ['print'], 'uv print': ['print'], sublimation: ['print'], embroidery: ['print'] };
const waysOf = (g: Card): Technique[] => { const w = [...new Set(g.marks.flatMap(m => WAYS[m] ?? []))]; return w.length ? w : ['engrave']; };
const COVERS: [string, string, string][] = [['', 'As it came', ''], ...Object.entries(TONES).map(([k, t]) => [k, t.name, t.color] as [string, string, string])];

const Part = ({ title, children }: { title: string; children: ReactNode }) => <fieldset className="border-t border-line py-5"><legend className="float-left mb-3 w-full font-display text-h4">{title}</legend><div className="clear-both">{children}</div></fieldset>;
const Swatches = ({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: [string, string, string][] }) => (
  <div><p className="mb-2 text-[.95rem] text-soft">{label}: <span className="text-ink">{options.find(o => o[0] === value)?.[1]}</span></p><div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2.5">{options.map(([k, n, c]) => <button key={k || 'none'} type="button" role="radio" aria-checked={value === k} aria-label={n} title={n} onClick={() => set(k)} className="size-11.5 rounded-full border-3 border-page outline outline-edge aria-checked:outline-2 aria-checked:outline-ink" style={{ background: c || 'conic-gradient(#d49a2a,#2f4236,#a9c3c8,#3b281e,#d49a2a)', boxShadow: 'inset -4px -6px 9px rgb(0 0 0/.22), inset 4px 5px 8px rgb(255 255 255/.25)' }} />)}</div></div>
);
const Slide = ({ label, value, set, min, max, step }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number }) => <label className="block"><span className="text-[.95rem] text-soft">{label}</span><input type="range" className="bead" min={min} max={max} step={step} value={value} onChange={e => set(+e.target.value)} style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} /></label>;

export function Studio({ pieces, boxes }: { pieces: Card[]; boxes: GiftBox[] }) {
  const { settings } = useShop(), { people } = useNeed(), gift = (s: string) => pieces.find(g => g.slug === s) ?? pieces[0], shelved = pieces.filter(g => g.shelf), others = pieces.filter(g => !g.shelf);
  const canvas = useRef<HTMLCanvasElement>(null), engine = useRef<Engine | null>(null), lib = useRef<typeof import('@/lib/studio/engine') | null>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(''), [light, setLight] = useState<'live' | 'developing' | 'ready'>('live'), [busy, setBusy] = useState(true), [saving, setSaving] = useState(false), [added, setAdded] = useState(false);
  const [mode, setMode] = useState<Mode>('piece'), [slug, setSlug] = useState(gift('brass-bowl').slug), [finish, setFinish] = useState(gift('brass-bowl').colours[0]?.[0] ?? '');
  const [kind, setKind] = useState<'name' | 'logo'>('name'), [words, setWords] = useState('Ananya'), [logo, setLogo] = useState<{ canvas: HTMLCanvasElement; ratio: number; file: string } | null>(null), [logoBad, setLogoBad] = useState(''), [way, setWay] = useState<Technique>('engrave'), [size, setSize] = useState(0.26), [turn, setTurn] = useState(0);
  const [trio, setTrio] = useState<Record<Shelf, string>>({ finish: 'wild-honey', use: 'leather-notebook', keep: 'brass-bowl' }), [look, setLook] = useState<BoxLook>({ cloth: 'cocoa', lining: 'shell', rope: 'natural', lid: 'For Ananya, who asked the right question.' }), [open, setOpen] = useState(true);
  const [own, setOwn] = useState<{ name: string; tris: number } | null>(null), [ownFinish, setOwnFinish] = useState(''), [ownBad, setOwnBad] = useState(''), drop = useRef<HTMLInputElement>(null);

  // read ?piece= or ?box= once, then start the camera
  useEffect(() => {
    const p = new URLSearchParams(location.search), piece = pieces.find(g => g.slug === p.get('piece')), ids = p.get('box')?.split('.'), has = (l: typeof CLOTHS, k: string) => (l.some(x => x[0] === p.get(k)) ? p.get(k)! : undefined);
    if (piece) { setSlug(piece.slug); setFinish(piece.colours[0]?.[0] ?? ''); setWay(waysOf(piece)[0]); }
    else if (ids?.length === 3 && ids.every(i => shelved.some(g => g.slug === i))) { setMode('box'); setTrio(Object.fromEntries(ids.map(i => [gift(i).shelf, i])) as Record<Shelf, string>); setLook(l => ({ ...l, cloth: has(CLOTHS, 'cloth') ?? l.cloth, lining: has(LININGS, 'lining') ?? l.lining })); }
    let gone = false;
    import('@/lib/studio/engine').then(async m => {
      if (gone) return; await document.fonts.ready; lib.current = m;
      try { const e = new m.Studio(canvas.current!); e.onState = setLight; engine.current = e; (window as { __studio?: Engine }).__studio = e; setReady(true); }
      catch { setFailed('This browser cannot draw in 3D. The pictures and prices on the gift pages work as usual.'); }
    }, () => setFailed('The studio could not load. Please check the connection and reload.'));
    return () => { gone = true; engine.current?.dispose(); engine.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback((job: Promise<unknown>) => { setBusy(true); job.then(() => setBusy(false), () => { setBusy(false); setFailed('That piece could not be loaded. Please try another one.'); }); }, []);
  const it = gift(slug), hex = it.colours[0]?.[0] === finish ? undefined : it.colours.find(c => c[0] === finish)?.[1];
  useEffect(() => { if (ready && mode === 'piece') { setFailed(''); load(engine.current!.piece(it.model, hex, it.shelf === 'finish' ? 0.36 : undefined)); } /* the finish is handled below */ }, [ready, mode, slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && mode === 'piece' && !busy) engine.current!.finish(hex); }, [finish]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && mode === 'box') { setFailed(''); load(engine.current!.pack((['keep', 'use', 'finish'] as const).map(s => ({ model: gift(trio[s]).model, shelf: s })), look)); } }, [ready, mode, trio]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && mode === 'box') engine.current!.dress(look); }, [look]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && mode === 'box') engine.current!.toggle(open); }, [open, ready, mode]);
  const nameMark = useMemo(() => { if (!ready || !words.trim()) return null; const n = Math.min(4, Math.max(1.6, words.length * 0.55)); return { canvas: lib.current!.lines(words, 1024, Math.round(1024 / n), Math.round((1024 / n) * 0.62)), ratio: n }; }, [ready, words]);
  useEffect(() => { if (!ready || mode === 'box') return; const m = kind === 'logo' ? logo : nameMark; engine.current!.setMark(m ? { canvas: m.canvas, ratio: m.ratio, technique: way, size, turn, words: kind === 'name' } : null); }, [ready, mode, kind, logo, nameMark, way, size, turn, own]);

  const choose = (s: string) => { const g = gift(s), w = waysOf(g); setSlug(s); setFinish(g.colours[0]?.[0] ?? ''); if (!w.includes(way)) setWay(w[0]); setAdded(false); };
  async function takeLogo(f?: File) { if (!f) return; setLogoBad(''); try { const m = await lib.current!.logoFrom(f); setLogo({ ...m, file: f.name }); setKind('logo'); } catch { setLogoBad('That picture could not be read. A PNG or SVG works best.'); } }
  async function takeModel(f?: File) { if (!f) return; setOwnBad(''); setBusy(true); try { const tris = await engine.current!.own(f); setOwn({ name: f.name, tris }); setOwnFinish(''); } catch (e) { setOwnBad((e as Error).message === 'type' ? 'Please use a GLB, GLTF, STL or OBJ file.' : 'That model could not be opened. If it is a GLTF with separate files, export it as one GLB.'); } setBusy(false); }
  async function photograph() {
    setSaving(true); const b = await engine.current!.photograph(); setSaving(false); if (!b) return; const name = `overhand-${mode === 'box' ? 'box' : mode === 'own' ? 'model' : slug}.png`;
    const claude = (window as { claude?: { use(n: string): Promise<{ save(f: { filename: string; data: Blob }): Promise<void> } | null> } }).claude;
    if (claude) { const d = await claude.use('downloads'); if (d) { await d.save({ filename: name, data: b }).catch(() => {}); return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // a tap moves the mark, a drag turns the piece
  const down = useRef<[number, number]>([0, 0]);
  const items = (['finish', 'use', 'keep'] as const).map(s => gift(trio[s])), min = mode === 'box' ? 10 : smallest(it.prices), q = Math.max(min, people), one = mode === 'box' ? quote(settings, items.map(i => i.prices), q).per : priceAt(it.prices, q), days = mode === 'box' ? 15 : it.days;

  const mark = (ways: Technique[]) => (
    <Part title="Your mark">
      <div className="mb-4 flex gap-2" role="radiogroup" aria-label="What to put on it"><button type="button" role="radio" aria-checked={kind === 'name'} className={chip} onClick={() => setKind('name')}>A name</button><button type="button" role="radio" aria-checked={kind === 'logo'} className={chip} onClick={() => setKind('logo')}>Your logo</button></div>
      {kind === 'name' ? <label className="grid gap-1.5"><span className="text-[.95rem] text-soft">Each person can have their own</span><input id="st-name" className="field" maxLength={26} value={words} onChange={e => setWords(e.target.value)} /></label>
        : <div><label className="flex min-h-13 cursor-pointer items-center justify-center rounded-md border border-dashed border-edge bg-paper px-4 text-center hover:border-ink focus-within:outline-2 focus-within:outline-ink"><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={e => void takeLogo(e.target.files?.[0])} />{logo ? `${logo.file}. Change it` : 'Choose a PNG, SVG or JPG'}</label><p className="mt-2 text-small text-soft">{logoBad ? <span className="text-clay">{logoBad}</span> : 'The file stays in your browser until you send it to us.'}</p></div>}
      {ways.length > 1 && <label className="mt-4 grid gap-1.5"><span className="text-[.95rem] text-soft">How it is made</span><select className="field field-select" value={way} onChange={e => setWay(e.target.value as Technique)}>{ways.map(w => <option key={w} value={w}>{TECHNIQUES[w].name}</option>)}</select></label>}
      <div className="mt-4 grid grid-cols-2 gap-5"><Slide label="Size" value={size} set={setSize} min={0.08} max={0.75} step={0.01} /><Slide label="Turn" value={turn} set={setTurn} min={-90} max={90} step={1} /></div>
      {size > 0.48 && <p className="mt-1 text-small">This large it starts to look like a sign. We would go smaller.</p>}
    </Part>
  );
  return (
    <section data-ground className="grid bg-shell lg:h-[calc(100svh-74px)] lg:min-h-[620px] lg:grid-cols-[1fr_minmax(360px,430px)]">
      <h1 className="sr-only">3D studio for corporate gifts</h1>
      <div className="relative h-[min(62svh,520px)] min-w-0 max-lg:sticky max-lg:top-[74px] max-lg:z-10 max-lg:h-[46svh] lg:h-full">
        <canvas ref={canvas} tabIndex={0} aria-label="Live view. Drag to turn, tap the piece to move the mark." className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={e => { down.current = [e.clientX, e.clientY]; }} onPointerUp={e => { if (mode !== 'box' && Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) < 5) engine.current?.tap(e.clientX, e.clientY); }} />
        <div role="radiogroup" aria-label="What to work on" className="absolute top-4 left-4 flex flex-wrap gap-2 *:bg-page/85">{([['piece', 'A piece'], ['box', 'A box'], ['own', 'Your own model']] as [Mode, string][]).map(([m, n]) => <button key={m} type="button" role="radio" aria-checked={mode === m} className={`${chip} aria-checked:bg-ink`} onClick={() => { setMode(m); setAdded(false); if (m === 'own') setWay('engrave'); else if (m === 'piece') choose(slug); }}>{n}</button>)}</div>
        <p className="pointer-events-none absolute bottom-4 left-5 max-w-[34ch] text-small text-ink max-sm:hidden" aria-live="polite">{failed || (busy ? 'Setting it on the table' : light === 'developing' ? 'Hold still, the photograph is developing' : mode === 'box' ? 'Drag to turn the box' : 'Drag to turn. Tap the piece to move your mark.')}</p>
        <div className="absolute right-4 bottom-3.5 flex gap-2">{mode === 'box' && <button type="button" className={`${chip} bg-page/85`} onClick={() => setOpen(!open)}>{open ? 'Close the lid' : 'Open the lid'}</button>}<button type="button" className={`${chip} bg-page/85`} disabled={!ready || busy || saving} onClick={() => void photograph()}>{saving ? 'Developing' : 'Save a photograph'}</button></div>
      </div>
      <aside aria-label="Options" className="relative z-20 flex min-w-0 flex-col bg-page lg:h-full lg:overflow-hidden">
        <div className="flex-1 px-[clamp(18px,2vw,30px)] pt-5 pb-2 lg:overflow-y-auto">
          {mode === 'piece' && <>
            <label className="mb-5 grid gap-1.5"><span className="text-[.95rem] text-soft">Piece</span><select className="field field-select" value={slug} onChange={e => choose(e.target.value)}>{(Object.keys(SHELVES) as Shelf[]).map(s => <optgroup key={s} label={SHELVES[s].name}>{shelved.filter(g => g.shelf === s).map(g => <option key={g.slug} value={g.slug}>{g.name}</option>)}</optgroup>)}{others.length > 0 && <optgroup label="Everyday">{others.map(g => <option key={g.slug} value={g.slug}>{g.name}</option>)}</optgroup>}</select></label>
            {it.colours.length > 1 && <Part title="Finish"><Swatches label="Colour" value={finish} set={setFinish} options={it.colours.map(([n, c]) => [n, n, c])} /></Part>}
            {mark(waysOf(it))}
          </>}
          {mode === 'box' && <>
            <div className="grid gap-3.5 pb-5">{(Object.keys(SHELVES) as Shelf[]).map(s => <label key={s} className="grid gap-1.5"><span className="text-[.95rem] text-soft">{SHELVES[s].name}</span><select className="field field-select" value={trio[s]} onChange={e => { setTrio({ ...trio, [s]: e.target.value }); setAdded(false); }}>{shelved.filter(g => g.shelf === s).map(g => <option key={g.slug} value={g.slug}>{g.name}, {inr(priceAt(g.prices, q))}</option>)}</select></label>)}</div>
            <Part title="The box"><div className="grid gap-4.5"><Swatches label="Cloth" value={look.cloth} set={v => setLook({ ...look, cloth: v })} options={CLOTHS} /><Swatches label="Lining" value={look.lining} set={v => setLook({ ...look, lining: v })} options={LININGS} /><Swatches label="Rope" value={look.rope} set={v => setLook({ ...look, rope: v })} options={ROPES} /></div></Part>
            <Part title="Inside the lid"><label className="grid gap-1.5"><span className="text-[.95rem] text-soft">It is the first thing they read</span><textarea id="st-lid" rows={3} maxLength={120} className="field" value={look.lid} onChange={e => setLook({ ...look, lid: e.target.value })} /></label></Part>
          </>}
          {mode === 'own' && <>
            <div className="pb-5" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void takeModel(e.dataTransfer.files[0]); }}>
              <h2 className="text-h3">See your own product here</h2><p className="mt-2 mb-4 text-soft">Bring a GLB, STL or OBJ file. We light it like everything else and you can place a logo on it.</p>
              <input ref={drop} type="file" accept=".glb,.gltf,.stl,.obj" className="sr-only" tabIndex={-1} aria-hidden onChange={e => void takeModel(e.target.files?.[0])} />
              <button type="button" onClick={() => drop.current?.click()} disabled={!ready} className="grid min-h-28 w-full place-items-center rounded-md border border-dashed border-edge bg-paper px-4 text-center hover:border-ink">{own ? <span>{own.name}<span className="block text-small text-soft">{own.tris.toLocaleString('en-IN')} faces. Drop another to change it.</span></span> : 'Drop a file here or choose one'}</button>
              <p className="mt-2 text-small text-soft">{ownBad ? <span className="text-clay">{ownBad}</span> : 'The model opens in your browser and is not uploaded.'}</p></div>
            {own && <><Part title="Try a finish"><Swatches label="Surface" value={ownFinish} set={v => { setOwnFinish(v); engine.current?.cover(v || null); }} options={COVERS} /></Part>{mark(['engrave', 'deboss', 'gold', 'silver', 'print'])}</>}
          </>}
        </div>
        {mode !== 'own' ? <div className="border-t border-line bg-mist px-[clamp(18px,2vw,30px)] py-4">
          <div className="flex items-end justify-between gap-4"><Stepper value={q} min={min} onChange={n => { setNeed({ people: n }); setAdded(false); }} /><div className="text-right" aria-live="polite"><div className="font-display text-[1.9rem]/none font-medium tracking-[-.04em] tabular-nums">{inr(one)}</div><span className="text-small text-soft">each, before GST</span></div></div>
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">{added ? <ButtonLink href="/your-list">Added. See your list</ButtonLink> : <Button onClick={() => { if (mode === 'box') addLine({ name: boxes.find(b => b.items.join() === items.map(i => i.slug).join())?.name ?? `Your box with ${items[2].name.toLowerCase()}`, items: items.map(i => i.slug), boxed: true, qty: q, href: `/studio?box=${items.map(i => i.slug).join('.')}&cloth=${look.cloth}&lining=${look.lining}`, note: `${CLOTHS.find(p => p[0] === look.cloth)![1]} cloth, ${LININGS.find(p => p[0] === look.lining)![1].toLowerCase()} lining, ${ROPES.find(p => p[0] === look.rope)![1].toLowerCase()} rope${look.lid.trim() ? `. Lid: "${look.lid.trim()}"` : ''}` }); else addLine({ name: it.name, items: [slug], boxed: false, qty: q, href: `/gifts/${slug}`, note: `${finish ? `${finish}, ` : ''}${TECHNIQUES[way].name.toLowerCase()} with ${kind === 'logo' ? 'your logo' : 'names'}` }); setAdded(true); }}>Add to your list</Button>}
            <span className="text-small text-soft">{makeDays(days, q)} working days{setupFee(settings, q) ? `, ${inr(setupFee(settings, q))} setup once` : ', no setup charge'}</span></div>
        </div> : <div className="border-t border-line bg-mist px-[clamp(18px,2vw,30px)] py-5"><p>If it can be made by hand we will tell you how, how long and what it costs.</p><p className="mt-2"><Link href="/contact" className="link">Ask about making this</Link></p></div>}
      </aside>
    </section>
  );
}
