'use client';
import { useEffect, useRef } from 'react';
import type { Card } from '@/lib/data';
import { setNeed, useNeed } from '@/lib/need';
import { inr, makeDays, priceAt, smallest } from '@/lib/price';

const MAX = 3000, toQty = (v: number) => { const q = 10 * (MAX / 10) ** (v / 1000); return q < 100 ? Math.round(q / 5) * 5 : q < 500 ? Math.round(q / 10) * 10 : Math.round(q / 50) * 50; }, toV = (q: number) => Math.round((Math.log(Math.min(MAX, Math.max(10, q)) / 10) / Math.log(MAX / 10)) * 1000);

/** Draws exactly as many parcels as the number says, each tied by hand. */
function Parcels({ n }: { n: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, draw = () => {
      const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio, 2), g = c.getContext('2d')!; if (!w) return;
      c.width = w * d; c.height = h * d; g.scale(d, d); let cols = n; for (let k = 1; k <= n; k++) { const s = w / k; if (Math.floor(h / (s * .8)) * k >= n) { cols = k; break; } }
      const cw = Math.min(w / cols, 96), chh = cw * .8, bw = cw * .86, bh = chh * .84, per = Math.max(cols, Math.floor(w / cw)), rows = Math.ceil(n / per), y0 = h - rows * chh; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, tones = ['#3b281e', '#4a3326', '#2f4236', '#c99a3a', '#7e9ca2', '#5a4030'];
      for (let i = 0; i < n; i++) { const x = (i % per) * cw + (cw - bw) / 2, y = y0 + (rows - 1 - Math.floor(i / per)) * chh + (chh - bh), t = tones[Math.floor(rnd() * rnd() * tones.length)], k = (rnd() - .5) * .05 * (bw > 14 ? 1 : 0); g.save(); g.translate(x + bw / 2, y + bh); g.rotate(k); g.fillStyle = t; g.fillRect(-bw / 2, -bh, bw, bh); if (bw > 5) { g.fillStyle = '#e9dfca'; const l = Math.max(.7, bw * .05); g.fillRect(-l / 2, -bh, l, bh); g.fillRect(-bw / 2, -bh * .56 - l / 2, bw, l); if (bw > 26) { g.strokeStyle = '#e9dfca'; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(-bw * .13, -bh * .74); g.quadraticCurveTo(0, -bh * .5, bw * .1, -bh * .42); g.moveTo(bw * .13, -bh * .76); g.quadraticCurveTo(0, -bh * .5, -bw * .1, -bh * .42); g.stroke(); } } g.restore(); }
    };
    const ro = new ResizeObserver(draw); ro.observe(c); draw(); return () => ro.disconnect();
  }, [n]);
  return <canvas ref={ref} role="img" aria-label={`${n} tied parcels`} className="size-full" />;
}
export function Quantity({ gift: g }: { gift: Card }) {
  const { people } = useNeed(), q = Math.min(MAX, Math.max(10, people)), min = smallest(g.prices);
  return (
    <>
      <div className="mt-7 h-[clamp(200px,26vw,340px)]"><Parcels n={q} /></div>
      <input type="range" aria-label="Number of people" aria-valuetext={`${q} people`} min={0} max={1000} step={5} value={toV(q)} onChange={e => setNeed({ people: toQty(+e.target.value) })} className="bead mt-1" />
      <div className="mt-5 grid gap-x-[clamp(18px,3vw,48px)] gap-y-5 sm:grid-cols-3" aria-live="polite">{[[q.toLocaleString('en-IN'), 'people'], [inr(priceAt(g.prices, q)), `each for ${g.name.toLowerCase()}${q < min ? `, from ${min}` : ''}`], [`${makeDays(g.days, q)} days`, 'working days to make, after you approve the sample']].map(([a, b]) => <div key={b}><div className="font-display text-figure font-medium tracking-[-.05em] tabular-nums">{a}</div><p className="mt-1.5 text-soft">{b}</p></div>)}</div>
    </>
  );
}
