'use client';
import Link from 'next/link';
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { pricesCell, shiftPrices } from '@/lib/store/cells';
import { rupees } from '@/lib/store/rules';
import type { Product } from '@/lib/store/types';
import { pricesProblem } from '@/lib/store/validate';
import { deleteProductsAction, savePricesAction, shiftPricesAction, updateProductsAction } from './actions';
import { count } from './look';
import { Button, Check, Dialog, Empty, first, input, Pick, Picture, Problems, Switch, Text, useSay } from './ui';

export type Line = Omit<Product, 'blurb' | 'body' | 'days' | 'model' | 'colours' | 'marks' | 'spec' | 'shelf' | 'craft' | 'life' | 'lifeDays' | 'fit'>;
type Sort = 'site' | 'name' | 'category' | 'low' | 'high' | 'min';
const low = (p: Line) => p.prices.at(-1)?.[1] ?? -1, high = (p: Line) => p.prices[0]?.[1] ?? -1, min = (p: Line) => p.prices[0]?.[0] ?? -1, PAGE = 100;
const bar = 'min-h-10 rounded-md border border-edge bg-paper px-3 text-[.9375rem] max-md:min-h-11 max-md:text-[1rem]';

export function ProductsTable({ products, categories, base, used, start }: { products: Line[]; categories: [string, string][]; base: string; used: Record<string, string>; start: { category: string; missing: string; state: string; find: string } }) {
  const say = useSay(), [f, setF] = useState({ ...start, range: '' }), [sort, setSort] = useState<{ by: Sort; up: boolean }>({ by: 'site', up: true }), [show, setShow] = useState(PAGE), [picked, setPicked] = useState<Set<string>>(new Set()), [edit, setEdit] = useState(''), [dialog, setDialog] = useState<'' | 'move' | 'shift' | 'delete'>(''), [busy, go] = useTransition();
  const search = useRef<HTMLInputElement>(null), find = useDeferredValue(f.find), names = useMemo(() => new Map(categories), [categories]);
  const list = useMemo(() => {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean), l = products.filter(p => {
      if (f.category && p.category !== f.category) return false; if (f.range && p.range !== f.range) return false; if (f.state && p.active !== (f.state === 'on')) return false; if (f.missing === 'picture' && p.images.length) return false; if (f.missing === 'price' && p.prices.length) return false;
      const t = `${p.name} ${p.slug} ${names.get(p.category) ?? ''} ${p.tags.join(' ')}`.toLowerCase(); return words.every(w => t.includes(w));
    });
    if (sort.by === 'site') return sort.up ? l : [...l].reverse(); const v = { name: (p: Line) => p.name.toLowerCase(), category: (p: Line) => names.get(p.category) ?? '', low, high, min }[sort.by];
    return [...l].sort((a, b) => { const x = v(a), y = v(b); return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * (sort.up ? 1 : -1); });
  }, [products, f.category, f.range, f.state, f.missing, find, sort, names]);
  const set = (k: string, v: string) => { setF({ ...f, [k]: v }); setShow(PAGE); setPicked(new Set()); }, filtered = f.find || f.category || f.range || f.state || f.missing, chosen = products.filter(p => picked.has(p.slug)), all = list.length > 0 && list.every(p => picked.has(p.slug));
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === '/' && !(e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); search.current?.focus(); search.current?.select(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const turn = (slugs: string[], active: boolean) => go(async () => { const r = await updateProductsAction(slugs, { active }); if (!r.ok) return say(first(r.problems), true); if (r.value.skipped.length) say(`${r.value.skipped.join(', ')} ${r.value.skipped.length === 1 ? 'has' : 'have'} no price, so ${r.value.skipped.length === 1 ? 'it stays' : 'they stay'} off. Add a price first.`, true); else say(`${count(r.value.changed, 'product')} turned ${active ? 'on' : 'off'}.`); });
  const Head = ({ by, children, right, className = '' }: { by: Sort; children: string; right?: boolean; className?: string }) => <th scope="col" aria-sort={sort.by === by ? (sort.up ? 'ascending' : 'descending') : undefined} className={`px-2 py-1 font-medium ${right ? 'text-right' : ''} ${className}`}><button type="button" className="min-h-8 hover:underline" onClick={() => setSort(s => (s.by !== by ? { by, up: true } : s.up ? { by, up: false } : { by: 'site', up: true }))}>{right && sort.by === by && <span aria-hidden className="pr-1">{sort.up ? '↑' : '↓'}</span>}{children}{!right && sort.by === by && <span aria-hidden className="pl-1">{sort.up ? '↑' : '↓'}</span>}</button></th>;

  if (!products.length) return <Empty title="There are no products yet"><p>Add one with the button above, or import a CSV file with many at once. The import page has a template.</p></Empty>;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input ref={search} type="search" value={f.find} onChange={e => set('find', e.target.value)} onKeyDown={e => { if (e.key === 'Escape') set('find', ''); }} aria-label="Search products" placeholder="Search by name, address or tag. Press / to jump here" className={`${bar} min-w-0 grow md:max-w-[400px]`} />
        <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto">
          <select aria-label="Category" value={f.category} onChange={e => set('category', e.target.value)} className={bar}><option value="">All categories</option>{categories.map(([s, n]) => <option key={s} value={s}>{n}</option>)}</select>
          <select aria-label="Range" value={f.range} onChange={e => set('range', e.target.value)} className={bar}><option value="">Both ranges</option><option value="everyday">Everyday</option><option value="original">Originals</option></select>
          <select aria-label="On or off" value={f.state} onChange={e => set('state', e.target.value)} className={bar}><option value="">On and off</option><option value="on">Only on</option><option value="off">Only off</option></select>
          <select aria-label="Missing" value={f.missing} onChange={e => set('missing', e.target.value)} className={bar}><option value="">Complete or not</option><option value="picture">No picture</option><option value="price">No price</option></select>
        </div>
        {filtered && <Button kind="quiet" onClick={() => { setF({ category: '', missing: '', state: '', find: '', range: '' }); setPicked(new Set()); }}>Clear</Button>}
        <p className="ml-auto text-soft tabular-nums" aria-live="polite">{list.length === products.length ? count(list.length, 'product') : `${list.length} of ${count(products.length, 'product')}`}</p>
      </div>
      <div className={`sticky top-14 z-20 mb-2 flex min-h-12 flex-wrap items-center gap-2 rounded-md px-3 py-1.5 ${picked.size ? 'bg-marigold' : 'bg-mist'}`}>
        <Check label={picked.size ? `${picked.size} chosen` : 'Choose all'} checked={all} onChange={e => setPicked(e.target.checked ? new Set(list.map(p => p.slug)) : new Set())} />
        {picked.size > 0 && <><Button small disabled={busy} onClick={() => turn([...picked], true)}>Turn on</Button><Button small disabled={busy} onClick={() => turn([...picked], false)}>Turn off</Button><Button small onClick={() => setDialog('move')}>Move</Button><Button small onClick={() => setDialog('shift')}>Change prices</Button><Button small kind="danger" onClick={() => setDialog('delete')}>Delete</Button></>}
      </div>
      {!list.length ? <Empty title="No product fits these filters"><p>Try fewer words, or press Clear to see all of them.</p></Empty> :
        <table className="w-full border-collapse max-md:block"><caption className="sr-only">Products</caption>
          <thead className="max-md:hidden"><tr className="border-b border-ink text-left text-[.875rem]"><td className="w-9" /><td className="w-14" /><Head by="name">Name</Head><Head by="category">Category</Head><th scope="col" className="px-2 font-medium max-lg:hidden">Range</th><Head by="low" right>Lowest price</Head><Head by="high" right>Highest price</Head><Head by="min" right>Smallest order</Head><th scope="col" className="w-28 px-2 text-right font-medium">On the site</th></tr></thead>
          <tbody className="max-md:block">{list.slice(0, show).map(p => (
            <Fragment key={p.slug}><tr className={`border-b border-line max-md:grid max-md:grid-cols-[28px_52px_minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-2.5 max-md:py-2 ${picked.has(p.slug) ? 'bg-mist' : 'hover:bg-paper'} ${p.active ? '' : 'text-soft'}`}>
              <td className="pl-1 max-md:row-span-2"><input type="checkbox" aria-label={`Choose ${p.name}`} checked={picked.has(p.slug)} onChange={e => { const n = new Set(picked); if (e.target.checked) n.add(p.slug); else n.delete(p.slug); setPicked(n); }} className="block size-4.5 accent-ink max-md:size-5.5" /></td>
              <td className="py-1.5 max-md:row-span-2 max-md:py-0"><Picture at={p.images[0] ?? ''} className="size-11 rounded-sm max-md:size-13" /></td>
              <td className="px-2 max-md:px-0"><Link href={`${base}/products/${p.slug}`} className="font-medium no-underline hover:underline">{p.name}</Link><span className="block text-[.8125rem] text-soft max-md:hidden">{p.slug}</span></td>
              <td className="px-2 max-md:hidden">{names.get(p.category) ?? p.category}</td><td className="px-2 max-lg:hidden">{p.range === 'original' ? 'Original' : 'Everyday'}</td>
              <td className="px-1 text-right max-md:col-start-3 max-md:row-start-2 max-md:px-0 max-md:text-left"><button type="button" aria-expanded={edit === p.slug} aria-label={`Change the price of ${p.name}`} onClick={() => setEdit(edit === p.slug ? '' : p.slug)} className="min-h-8 rounded-sm px-1.5 tabular-nums underline decoration-edge decoration-dotted underline-offset-4 hover:bg-marigold hover:text-ink max-md:min-h-9 max-md:px-0">{p.prices.length ? <>{rupees(low(p))}<span className="md:hidden">{low(p) !== high(p) && ` to ${rupees(high(p))}`}, from {min(p)}</span></> : 'Add a price'}</button></td>
              <td className="px-2 text-right tabular-nums max-md:hidden">{p.prices.length ? rupees(high(p)) : ''}</td><td className="px-2 text-right tabular-nums max-md:hidden">{p.prices.length ? min(p).toLocaleString('en-IN') : ''}</td>
              <td className="px-2 text-right max-md:col-start-4 max-md:row-span-2 max-md:row-start-1 max-md:px-0"><Switch on={p.active} set={v => turn([p.slug], v)} busy={busy} label={`${p.name} on the site`} /></td>
            </tr>{edit === p.slug && <tr className="border-b border-line bg-paper max-md:block"><td colSpan={9} className="p-3 max-md:block md:pl-[104px]"><InlinePrices p={p} base={base} close={() => setEdit('')} /></td></tr>}</Fragment>))}</tbody></table>}
      {list.length > show && <div className="mt-5 flex justify-center"><Button onClick={() => setShow(show + PAGE)}>Show {Math.min(PAGE, list.length - show)} more</Button></div>}
      {dialog === 'move' && <Move chosen={chosen} categories={categories} close={ok => { setDialog(''); if (ok) setPicked(new Set()); }} />}{dialog === 'shift' && <Shift chosen={chosen} close={ok => { setDialog(''); if (ok) setPicked(new Set()); }} />}{dialog === 'delete' && <Remove chosen={chosen} used={used} close={ok => { setDialog(''); if (ok) setPicked(new Set()); }} />}
    </>
  );
}

function InlinePrices({ p, base, close }: { p: Line; base: string; close: () => void }) {
  const say = useSay(), [v, setV] = useState(p.prices.length ? p.prices.map(([q, r]) => [q, String(r)] as [number, string]) : [[50, ''] as [number, string]]), [bad, setBad] = useState(''), [busy, go] = useTransition(), box = useRef<HTMLFormElement>(null), empty = !p.prices.length;
  useEffect(() => { const i = box.current?.querySelector<HTMLInputElement>('input[data-price]'); i?.focus(); i?.select(); }, []);
  const save = () => { const next = v.map(([q, r]) => [q, r.trim() ? Number(r.replace(/[₹,\s]/g, '')) : NaN] as [number, number]), wrong = pricesProblem(next); if (wrong) return setBad(wrong); go(async () => { const r = await savePricesAction(p.slug, next, pricesCell(p.prices)); if (!r.ok) return setBad(first(r.problems)); say(`The new price of ${p.name} is on the site.`); close(); }); };
  return (
    <form ref={box} onSubmit={e => { e.preventDefault(); save(); }} onKeyDown={e => { if (e.key === 'Escape') close(); }}><div className="flex flex-wrap items-end gap-2">
      {v.map(([q, r], i) => <label key={i} className="grid w-[92px] gap-1 text-[.8125rem] text-soft">{empty ? <input inputMode="numeric" aria-label="Quantity" value={q || ''} onChange={e => setV([[Number(e.target.value.replace(/\D/g, '')), r]])} className={`${input} text-right`} /> : <span className="text-right">{q.toLocaleString('en-IN')} pieces</span>}<input data-price inputMode="decimal" aria-label={`Price for one at ${q} pieces`} value={r} onChange={e => { setV(v.map((x, j) => (j === i ? [x[0], e.target.value] : x))); setBad(''); }} className={`${input} text-right text-ink tabular-nums`} /></label>)}
      <Button kind="solid" type="submit" disabled={busy}>{busy ? 'Saving' : 'Save'}</Button><Button onClick={close}>Cancel</Button><Link href={`${base}/products/${p.slug}#prices`} className="link px-2 py-2 text-[.875rem]">Change the quantities</Link></div>
      <p role={bad ? 'alert' : undefined} className={`mt-2 text-[.875rem] ${bad ? 'text-clay' : 'text-soft'}`}>{bad || 'Rupees for one piece before GST. Enter saves, Escape closes.'}</p></form>
  );
}
type Close = (done: boolean) => void;
function Move({ chosen, categories, close }: { chosen: Line[]; categories: [string, string][]; close: Close }) {
  const say = useSay(), [to, setTo] = useState(categories[0]?.[0] ?? ''), [busy, go] = useTransition(), [bad, setBad] = useState('');
  return <Dialog title={`Move ${count(chosen.length, 'product')}`} close={() => close(false)}><form className="grid gap-5" onSubmit={e => { e.preventDefault(); go(async () => { const r = await updateProductsAction(chosen.map(p => p.slug), { category: to }); if (!r.ok) return setBad(first(r.problems)); say(`${count(r.value.changed, 'product')} moved.`); close(true); }); }}><Pick label="To this category" error={bad} value={to} set={setTo} options={categories} /><div className="flex gap-2"><Button kind="solid" type="submit" disabled={busy}>Move them</Button><Button onClick={() => close(false)}>Cancel</Button></div></form></Dialog>;
}
function Shift({ chosen, close }: { chosen: Line[]; close: Close }) {
  const say = useSay(), [pc, setPc] = useState('5'), [near, setNear] = useState('1'), [busy, go] = useTransition(), [bad, setBad] = useState(''), n = Number(pc), good = pc.trim() !== '' && Number.isFinite(n) && n >= -90 && n <= 500 && n !== 0, list = chosen.filter(p => p.prices.length), none = chosen.length - list.length;
  return <Dialog wide title={`Change the prices of ${count(list.length, 'product')}`} close={() => close(false)}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (!good) return; go(async () => { const r = await shiftPricesAction(Object.fromEntries(list.map(p => [p.slug, pricesCell(p.prices)])), n, Number(near)); if (!r.ok) return setBad(first(r.problems)); say(`The prices of ${count(r.value.changed, 'product')} are changed.`); close(true); }); }}>
    <div className="grid grid-cols-2 gap-3"><Text label="Change in percent" hint="Use a minus to make them cheaper, for example -10." inputMode="text" value={pc} set={setPc} error={good || !pc ? undefined : 'Write a number from -90 to 500, and not 0.'} autoFocus /><Pick label="Round to" value={near} set={setNear} options={[['1', 'The nearest rupee'], ['5', 'The nearest 5 rupees'], ['10', 'The nearest 10 rupees']]} /></div>
    <div className="max-h-[46dvh] overflow-auto rounded-md border border-line bg-paper"><table className="w-full border-collapse text-[.875rem]"><thead className="sticky top-0 bg-mist text-left"><tr><th className="px-3 py-2 font-medium">Product</th><th className="px-3 py-2 font-medium">Pieces</th><th className="px-3 py-2 text-right font-medium">Now</th><th className="px-3 py-2 text-right font-medium">New</th></tr></thead>
      <tbody>{list.map(p => { const next = good ? shiftPrices(p.prices, n, Number(near)) : p.prices; return p.prices.map(([q, r], i) => <tr key={`${p.slug}${q}`} className={i === p.prices.length - 1 ? 'border-b border-line' : ''}>{i === 0 && <th scope="row" rowSpan={p.prices.length} className="px-3 py-1.5 text-left align-top font-normal">{p.name}</th>}<td className="px-3 py-1 tabular-nums">{q.toLocaleString('en-IN')}</td><td className="px-3 py-1 text-right text-soft tabular-nums">{rupees(r)}</td><td className="px-3 py-1 text-right font-medium tabular-nums">{rupees(next[i][1])}</td></tr>); })}</tbody></table></div>
    {none > 0 && <p className="text-soft">{count(none, 'product')} without a price will be left alone.</p>}{bad && <p role="alert" className="text-clay">{bad}</p>}
    <div className="flex gap-2"><Button kind="solid" type="submit" disabled={busy || !good || !list.length}>{busy ? 'Saving' : 'Save the new prices'}</Button><Button onClick={() => close(false)}>Cancel</Button></div></form></Dialog>;
}
export function Remove({ chosen, used, close }: { chosen: { slug: string; name: string }[]; used: Record<string, string>; close: Close }) {
  const say = useSay(), [busy, go] = useTransition(), [bad, setBad] = useState(''), held = chosen.filter(p => used[p.slug]);
  return <Dialog title={chosen.length === 1 ? `Delete ${chosen[0].name}?` : `Delete ${chosen.length} products?`} close={() => close(false)}>
    {held.length ? <><p>{held.length === 1 ? `${held[0].name} is part of the box ${used[held[0].slug]}.` : `${held.length} of these are part of a box, for example ${held[0].name} in ${used[held[0].slug]}.`} Take it out of the box first, or turn the product off.</p><div className="mt-5"><Button onClick={() => close(false)}>Close</Button></div></>
      : <><p>This cannot be undone. The page of {chosen.length === 1 ? 'this product' : 'each product'} will show "not found". If you may need {chosen.length === 1 ? 'it' : 'them'} again, turn {chosen.length === 1 ? 'it' : 'them'} off.</p>{chosen.length > 1 && <p className="mt-3 max-h-32 overflow-auto text-soft">{chosen.map(p => p.name).join(', ')}</p>}<Problems list={bad ? [{ field: '', message: bad }] : []} /><div className="mt-5 flex gap-2"><Button kind="danger" disabled={busy} onClick={() => go(async () => { const r = await deleteProductsAction(chosen.map(p => p.slug)); if (!r.ok) return setBad(first(r.problems)); say(`${count(r.value.deleted, 'product')} deleted.`); close(true); })}>{busy ? 'Deleting' : 'Delete'}</Button><Button onClick={() => close(false)}>Cancel</Button></div></>}
  </Dialog>;
}
