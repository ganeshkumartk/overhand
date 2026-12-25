'use client';
import { useRef, useState } from 'react';
import { isPictureRef } from '@/lib/store/pictures';
import { sendFile } from './upload';
import { Button, input, move, Picture } from './ui';

/** Pictures of one thing: upload, put in order by dragging or with the arrows, remove. */
export function PictureField({ base, value, set, max = 12, label = 'Pictures' }: { base: string; value: string[]; set: (v: string[]) => void; max?: number; label?: string }) {
  const [busy, setBusy] = useState(''), [bad, setBad] = useState<string[]>([]), [over, setOver] = useState(false), [drag, setDrag] = useState(-1), [key, setKey] = useState(''), pick = useRef<HTMLInputElement>(null), now = useRef(value); now.current = value;
  async function add(files: File[]) {
    const wrong: string[] = [], room = max === 1 ? 1 : max - now.current.length; if (files.length > room) wrong.push(`There is room for ${room} more. The rest was left out.`);
    for (const [i, f] of files.slice(0, room).entries()) { setBusy(files.length > 1 ? `Saving ${i + 1} of ${Math.min(files.length, room)}` : 'Saving'); const r = await sendFile(base, f, 'picture'); if (r.ok) { now.current = max === 1 ? [r.address] : [...now.current, r.address]; set(now.current); } else wrong.push(r.message); }
    setBusy(''); setBad(wrong);
  }
  const addKey = () => { const k = key.trim(); if (!k) return; if (!isPictureRef(k)) return setBad([`"${k}" is not a picture key or an upload address. To use a picture from the web, save it first and upload it here.`]); set(max === 1 ? [k] : [...value.filter(x => x !== k), k]); setKey(''); setBad([]); };
  return (
    <div className="grid gap-3">
      {value.length > 0 && <ul className="flex flex-wrap gap-3">{value.map((v, i) => (
        <li key={v} draggable={max > 1} onDragStart={e => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; }} onDragEnter={() => { if (drag >= 0 && drag !== i) { set(move(value, drag, i)); setDrag(i); } }} onDragOver={e => { if (drag >= 0) e.preventDefault(); }} onDragEnd={() => setDrag(-1)} className={`w-38 ${drag === i ? 'opacity-50' : ''} ${max > 1 ? 'cursor-grab' : ''}`}>
          <Picture at={v} size={480} alt={`Picture ${i + 1}`} className="aspect-square w-full rounded-md border border-line" />
          <div className="mt-1 flex items-center justify-between text-[.8125rem]"><span className="text-soft">{max === 1 ? '' : i === 0 ? 'Main' : i + 1}</span><span className="flex">{max > 1 && <><Button small kind="quiet" className="px-1.5!" disabled={i === 0} aria-label={`Move picture ${i + 1} forward`} onClick={() => set(move(value, i, i - 1))}>←</Button><Button small kind="quiet" className="px-1.5!" disabled={i === value.length - 1} aria-label={`Move picture ${i + 1} back`} onClick={() => set(move(value, i, i + 1))}>→</Button></>}<Button small kind="quiet" className="px-1.5!" aria-label={`Remove picture ${i + 1}`} onClick={() => set(value.filter((_, j) => j !== i))}>Remove</Button></span></div></li>))}</ul>}
      <div onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); void add([...e.dataTransfer.files]); }} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-edge px-4 py-4 ${over ? 'bg-marigold' : 'bg-paper'}`}>
        <Button disabled={!!busy || (max > 1 && value.length >= max)} onClick={() => pick.current?.click()}>{busy || (max === 1 ? 'Choose a picture' : 'Choose pictures')}</Button><p className="text-[.875rem] text-soft">or drop {max === 1 ? 'it' : 'them'} here. JPG, PNG or WebP, up to 8 MB each.</p>
        <input ref={pick} type="file" accept=".jpg,.jpeg,.png,.webp" multiple={max > 1} aria-label={label} className="sr-only" tabIndex={-1} onChange={e => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void add(l); }} /></div>
      {bad.length > 0 && <ul role="alert" className="text-[.875rem] text-clay">{bad.map(b => <li key={b}>{b}</li>)}</ul>}
      <details className="text-[.875rem]"><summary className="min-h-8 text-soft">Use a picture that is already on the site</summary><div className="mt-2 flex max-w-[460px] gap-2"><input value={key} onChange={e => setKey(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addKey(); } }} aria-label="Picture key" placeholder="ceramic-mug" className={input} /><Button onClick={addKey}>Add</Button></div></details>
    </div>
  );
}
