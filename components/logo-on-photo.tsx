'use client';
import { useRef, useState } from 'react';
import { readLogo, setLogo, useLogo } from '@/lib/logo';
import { Photo } from './photo';
import { chip } from './ui';

const INKS = [['own', 'Its own colours', 'multiply', 'none'], ['dark', 'One dark colour', 'multiply', 'brightness(0) opacity(.82)'], ['white', 'White', 'normal', 'brightness(0) invert(1) opacity(.92)']] as const;
/** The product picture, with the visitor's own logo laid on it. Drag it, size it, or use the arrow keys. */
export function LogoOnPhoto({ name, alt, can }: { name: string; alt: string; can: boolean }) {
  const logo = useLogo(), [at, setAt] = useState({ x: 50, y: 52 }), [size, setSize] = useState(20), [ink, setInk] = useState(0), [bad, setBad] = useState(''), box = useRef<HTMLDivElement>(null), held = useRef(false);
  const move = (x: number, y: number) => setAt({ x: Math.min(97, Math.max(3, x)), y: Math.min(97, Math.max(3, y)) });
  async function take(f?: File) { if (!f) return; setBad(''); try { setLogo(await readLogo(f)); } catch { setBad('That picture could not be read. A PNG or SVG works best.'); } }
  const pick = <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={e => { void take(e.target.files?.[0]); e.target.value = ''; }} />;
  return (
    <div ref={box} className="relative aspect-square md:aspect-auto md:min-h-[600px]">
      <Photo name={name} alt={alt} eager sizes="(max-width:800px) 100vw, 56vw" frame="absolute! inset-0" />
      {can && logo && <button type="button" aria-label="Your logo. Drag it, or move it with the arrow keys" className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none outline-offset-8 active:cursor-grabbing" style={{ left: `${at.x}%`, top: `${at.y}%`, width: `${size}%`, mixBlendMode: INKS[ink][2] }}
        onPointerDown={e => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}
        onPointerMove={e => { if (!held.current) return; const r = box.current!.getBoundingClientRect(); move(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); }}
        onKeyDown={e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); move(at.x + d[0], at.y + d[1]); } }}><img src={logo} alt="" draggable={false} className="block w-full select-none" style={{ filter: INKS[ink][3] }} /></button>}
      {can && (logo ? (
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md bg-page/92 px-4 py-2">
          <label className="flex min-w-36 flex-1 items-center gap-3 text-small"><span>Size</span><input type="range" className="bead" min={5} max={60} value={size} onChange={e => setSize(+e.target.value)} /></label>
          <select aria-label="Colour of the logo" className="field field-select min-h-11 w-auto py-1.5" value={ink} onChange={e => setInk(+e.target.value)}>{INKS.map((k, i) => <option key={k[0]} value={i}>{k[1]}</option>)}</select>
          <label className="link inline-flex min-h-11 cursor-pointer items-center text-small focus-within:outline-2">{pick}Change it</label><button type="button" className="link min-h-11 text-small" onClick={() => setLogo(null)}>Take it off</button></div>
      ) : <label className={`${chip} absolute bottom-4 left-4 cursor-pointer bg-page focus-within:outline-2 focus-within:outline-ink`}>{pick}Try your logo on it</label>)}
      {bad && <p role="alert" className="absolute inset-x-4 top-4 w-fit rounded-md bg-page px-4 py-2 text-clay">{bad}</p>}
    </div>
  );
}
