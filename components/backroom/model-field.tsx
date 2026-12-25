'use client';
import { useEffect, useRef, useState } from 'react';
import type { ModelFacts, showModel } from './model-view';
import { sendFile } from './upload';
import { Button, Check } from './ui';

export function ModelField({ base, value, set, colours }: { base: string; value: string; set: (v: string) => void; colours: [string, string][] }) {
  const [busy, setBusy] = useState(''), [bad, setBad] = useState(''), [over, setOver] = useState(false), pick = useRef<HTMLInputElement>(null);
  async function add(f?: File) { if (!f) return; setBad(''); setBusy('Sending 0 percent'); const r = await sendFile(base, f, 'model', p => setBusy(`Sending ${Math.round(p * 100)} percent`)); setBusy(''); if (r.ok) set(r.address); else setBad(r.message); }
  return (
    <div className="grid gap-3">{value && <View key={value} url={value} colours={colours} />}
      <div onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files[0]); }} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-edge px-4 py-4 ${over ? 'bg-marigold' : 'bg-paper'}`}>
        <Button disabled={!!busy} onClick={() => pick.current?.click()}>{busy || (value ? 'Replace the model' : 'Choose a model')}</Button>{value && !busy && <Button kind="quiet" onClick={() => set('')}>Remove</Button>}<p className="text-[.875rem] text-soft">or drop it here. A .glb file up to 25 MB.</p>
        <input ref={pick} type="file" accept=".glb" aria-label="3D model" tabIndex={-1} className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void add(f); }} /></div>
      {bad && <p role="alert" className="text-[.875rem] text-clay">{bad}</p>}
      <details className="text-[.875rem]"><summary className="min-h-8 text-soft">How the file has to be made</summary><ul className="mt-1 grid max-w-[64ch] list-disc gap-1 pl-5"><li>glTF binary 2.0 with textures packed inside and no Draco or Meshopt compression.</li><li>In metres, with y pointing up. A mug is about 0.1 high.</li><li>The origin is at the centre of the base, so the piece stands on the ground.</li><li>The material that changes colour is named "finish".</li><li>The mesh that takes the logo is named "brand".</li></ul></details></div>
  );
}
function View({ url, colours }: { url: string; colours: [string, string][] }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<ReturnType<typeof showModel> | null>(null), [f, setF] = useState<ModelFacts | null>(null), [bad, setBad] = useState(''), [paint, setPaint] = useState(''), [brand, setBrand] = useState(false);
  useEffect(() => { let off = false; import('./model-view').then(m => { if (off || !canvas.current) return; try { view.current = m.showModel(canvas.current, url, setF, setBad); } catch { setBad('This browser cannot show 3D. The file is saved all the same.'); } }); return () => { off = true; view.current?.dispose(); view.current = null; }; }, [url]);
  const cm = (n: number) => (n * 100).toLocaleString('en-IN', { maximumFractionDigits: 1 }), notes = f ? [...f.warnings, ...(f.finish ? [] : ['No material is named "finish", so its colour cannot be changed.']), ...(f.brand ? [] : ['No mesh is named "brand", so a logo cannot be placed on it.'])] : [];
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"><canvas ref={canvas} aria-label="The 3D model. Drag to turn it." role="img" className="aspect-[4/3] w-full cursor-grab touch-none rounded-md bg-mist" />
      <div className="grid content-start gap-3 text-[.875rem]">{bad ? <p role="alert" className="text-clay">{bad}</p> : !f ? <p className="text-soft">Opening the model.</p> : <><p>{cm(f.size[0])} wide, {cm(f.size[2])} deep and {cm(f.size[1])} high, in cm. {f.triangles.toLocaleString('en-IN')} triangles.</p>
        {f.finish && colours.length > 0 && <div><p className="mb-1.5 font-medium">Try a colour</p><div className="flex flex-wrap gap-1.5">{[['As it is', ''] as [string, string], ...colours].map(([n, h]) => <button key={n + h} type="button" aria-pressed={paint === h} onClick={() => { setPaint(h); view.current?.paint(h || null); }} className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-edge bg-paper px-2 aria-pressed:border-ink aria-pressed:outline-1 aria-pressed:outline-ink">{h && <span aria-hidden className="size-4 rounded-sm border border-edge" style={{ background: h }} />}{n}</button>)}</div></div>}
        {f.brand && <Check label="Show where the logo goes" checked={brand} onChange={e => { setBrand(e.target.checked); view.current?.brand(e.target.checked); }} />}
        {notes.length > 0 ? <div><p className="font-medium">Worth fixing</p><ul className="mt-1 grid list-disc gap-1 pl-5">{notes.map(n => <li key={n}>{n}</li>)}</ul></div> : <p>This file has everything the studio needs.</p>}</>}</div></div>
  );
}
