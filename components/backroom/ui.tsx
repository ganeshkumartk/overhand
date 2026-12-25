'use client';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { pictureUrl } from '@/lib/store/pictures';
import type { Problem } from '@/lib/store/validate';
import { button, type Look } from './look';

/* ---------- small pieces ---------- */
export const Button = ({ kind = 'line', small, className = '', ...p }: ComponentProps<'button'> & { kind?: Look; small?: boolean }) => <button type="button" {...p} className={`${button(kind, small)} ${className}`} />;
export const input = 'w-full min-h-10 max-md:min-h-11 rounded-md border border-edge bg-paper px-3 py-2 text-[.9375rem] leading-snug max-md:text-[1rem] focus:outline-2 focus:outline-offset-0 focus:outline-ink aria-invalid:border-clay aria-invalid:outline-clay';
export const Title = ({ children, side }: { children: ReactNode; side?: ReactNode }) => <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h1 className="text-[1.75rem] leading-tight">{children}</h1>{side && <div className="flex flex-wrap items-center gap-2">{side}</div>}</div>;
export const Section = ({ title, hint, children, id }: { title: string; hint?: ReactNode; children: ReactNode; id?: string }) => (
  <section id={id} className="grid gap-x-8 gap-y-4 border-t border-line py-6 first:border-t-0 first:pt-0 lg:grid-cols-[200px_minmax(0,1fr)]"><div><h2 className="text-[1.0625rem] leading-snug tracking-[-.015em]">{title}</h2>{hint && <p className="mt-1.5 max-w-[46ch] text-[.875rem] leading-snug text-soft">{hint}</p>}</div><div className="grid min-w-0 gap-4">{children}</div></section>
);
export const Empty = ({ title, children }: { title: string; children: ReactNode }) => <div className="grid justify-items-start gap-3 rounded-lg border border-line bg-paper px-5 py-8"><h2 className="text-[1.125rem] leading-snug">{title}</h2><div className="max-w-[60ch] text-soft">{children}</div></div>;

export function Field({ label, hint, error, children, className = '' }: { label: string; hint?: ReactNode; error?: string; className?: string; children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId(), about = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`grid content-start gap-1.5 ${className}`}><label htmlFor={id} className="text-[.875rem] font-medium">{label}</label>{children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': about })}
      {error && <p id={`${id}-e`} className="text-[.875rem] leading-snug text-clay">{error}</p>}{hint && <p id={`${id}-h`} className="text-[.8125rem] leading-snug text-soft">{hint}</p>}</div>
  );
}
export const Text = ({ label, hint, error, value, set, className, ...p }: { label: string; hint?: ReactNode; error?: string; value: string; set: (v: string) => void } & Omit<ComponentProps<'input'>, 'value'>) => <Field {...{ label, hint, error, className }}>{f => <input {...f} {...p} value={value} onChange={e => set(e.target.value)} className={input} />}</Field>;
export const Area = ({ label, hint, error, value, set, className, ...p }: { label: string; hint?: ReactNode; error?: string; value: string; set: (v: string) => void } & Omit<ComponentProps<'textarea'>, 'value'>) => <Field {...{ label, hint, error, className }}>{f => <textarea {...f} {...p} value={value} onChange={e => set(e.target.value)} className={`${input} field-sizing-content min-h-20`} />}</Field>;
export const Pick = ({ label, hint, error, value, set, options, className }: { label: string; hint?: ReactNode; error?: string; className?: string; value: string; set: (v: string) => void; options: [string, string][] }) => <Field {...{ label, hint, error, className }}>{f => <select {...f} value={value} onChange={e => set(e.target.value)} className={input}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>}</Field>;

/** on or off. The words say it too, so it does not depend on colour. */
export const Switch = ({ on, set, label, busy, words = true }: { on: boolean; set: (v: boolean) => void; label: string; busy?: boolean; words?: boolean }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => set(!on)} className="group inline-flex min-h-8 items-center gap-2 text-[.875rem] max-md:min-h-11">
    <span aria-hidden className={`relative h-5 w-9 rounded-md border border-ink duration-100 ${on ? 'bg-ink' : 'bg-paper'}`}><span className={`absolute top-0.5 size-3.5 rounded-sm duration-100 ${on ? 'left-[18px] bg-marigold' : 'left-0.5 bg-edge'}`} /></span>{words && <span className="w-6 text-left">{on ? 'On' : 'Off'}</span>}
  </button>
);
export function Picture({ at, size = 240, className = '', alt = '' }: { at: string; size?: number; className?: string; alt?: string }) {
  const [gone, setGone] = useState(''), url = pictureUrl(at, size);
  return url && gone !== url ? <img src={url} alt={alt} loading="lazy" decoding="async" ref={i => { if (i?.complete && !i.naturalWidth) setGone(url); }} onError={() => setGone(url)} className={`bg-mist object-cover ${className}`} /> : <span className={`grid place-items-center bg-mist text-center text-[.6875rem] leading-tight text-soft ${className}`}>{at ? 'Not found' : 'None'}</span>;
}
export const Check = ({ label, ...p }: ComponentProps<'input'> & { label: ReactNode }) => <label className="inline-flex min-h-8 items-center gap-2 text-[.9375rem] max-md:min-h-11"><input type="checkbox" {...p} className="size-4.5 shrink-0 accent-ink" />{label}</label>;
/** what went wrong, at the top of a form */
export function Problems({ list }: { list: Problem[] }) {
  const box = useRef<HTMLDivElement>(null); useEffect(() => { if (list.length) box.current?.focus(); }, [list]);
  return list.length ? <div ref={box} tabIndex={-1} role="alert" className="mb-5 rounded-md border border-clay bg-paper px-4 py-3 text-clay"><p className="font-medium">Nothing was saved yet.</p><ul className="mt-1 grid gap-1">{list.map((p, i) => <li key={i}>{p.message}</li>)}</ul></div> : null;
}

/* ---------- dialog ---------- */
export function Dialog({ title, close, children, wide }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const d = useRef<HTMLDialogElement>(null), id = useId(); useEffect(() => { const el = d.current!; if (!el.open) el.showModal(); return () => el.close(); }, []);
  return (
    <dialog ref={d} aria-labelledby={id} onCancel={e => { e.preventDefault(); close(); }} onMouseDown={e => { if (e.target === d.current) close(); }} className={`m-auto max-h-[92dvh] w-[calc(100vw-24px)] overflow-auto rounded-lg border border-ink bg-page p-0 text-ink backdrop:bg-ink/45 ${wide ? 'max-w-[860px]' : 'max-w-[520px]'}`}>
      <div className="p-5 md:p-6"><div className="mb-4 flex items-start justify-between gap-4"><h2 id={id} className="text-[1.25rem] leading-snug">{title}</h2><Button kind="quiet" small onClick={close}>Close</Button></div>{children}</div>
    </dialog>
  );
}

/* ---------- a line of news at the bottom ---------- */
type Say = (text: string, wrong?: boolean) => void;
const News = createContext<Say>(() => {});
export const useSay = () => useContext(News);
export function NewsBar({ children }: { children: ReactNode }) {
  const [n, setN] = useState<{ text: string; wrong: boolean; id: number } | null>(null), say = useCallback<Say>((text, wrong = false) => setN({ text, wrong, id: Date.now() }), []);
  useEffect(() => { if (!n || n.wrong) return; const t = setTimeout(() => setN(null), 5000); return () => clearTimeout(t); }, [n]);
  return <News value={say}>{children}<div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex justify-center">{n && <p key={n.id} className={`pointer-events-auto flex max-w-[680px] items-center gap-4 rounded-md px-4 py-2.5 text-[.9375rem] ${n.wrong ? 'bg-clay text-white' : 'bg-cocoa text-white'}`}>{n.text}<button type="button" className="min-h-8 font-medium underline" onClick={() => setN(null)}>Close</button></p>}</div></News>;
}
export const first = (p: Problem[]) => p[0]?.message ?? 'Something went wrong. Reload the page and try again.';
export function useLeaveWarning(dirty: boolean) { useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [dirty]); }
/** moves one thing in a list */
export const move = <T,>(l: T[], from: number, to: number) => { const n = [...l], [x] = n.splice(from, 1); n.splice(to, 0, x); return n; };
