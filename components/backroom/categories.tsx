'use client';
import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { slugify } from '@/lib/store/rules';
import type { Category } from '@/lib/store/types';
import type { Problem } from '@/lib/store/validate';
import { deleteCategoryAction, orderCategoriesAction, saveCategoryAction } from './actions';
import { PictureField } from './picture-field';
import { count } from './look';
import { Button, Dialog, Empty, first, move, Pick, Picture, Problems, Switch, Text, Title, useSay } from './ui';

export function Categories({ base, list, inside }: { base: string; list: Category[]; inside: Record<string, number> }) {
  const say = useSay(), [order, setOrder] = useState(list), [drag, setDrag] = useState(-1), [edit, setEdit] = useState<Category | 'new' | null>(null), [gone, setGone] = useState<Category | null>(null), [busy, go] = useTransition();
  useEffect(() => setOrder(list), [list]);
  const keep = (l: Category[]) => { setOrder(l); if (l.every((c, i) => c.slug === list[i]?.slug)) return; go(async () => { const r = await orderCategoriesAction(l.map(c => c.slug)); if (r.ok) say('The new order is on the site.'); else { say(first(r.problems), true); setOrder(list); } }); };
  const turn = (c: Category, active: boolean) => go(async () => { const r = await saveCategoryAction({ ...c, active }, c.slug); if (r.ok) say(`${c.name} is ${active ? 'on' : 'off'}.`); else say(first(r.problems), true); });
  return (
    <><Title side={<Button kind="solid" onClick={() => setEdit('new')}>Add a category</Button>}>Categories</Title><p className="mb-5 max-w-[70ch] text-soft">This is the order in the cabinet on the site. Drag a row, or use the arrows. A category that is off hides its products too.</p>
      {!order.length ? <Empty title="There are no categories yet"><p>Every product needs one. Add the first with the button above, or import a CSV file.</p></Empty> :
        <ol className="border-t border-ink">{order.map((c, i) => (
          <li key={c.slug} draggable onDragStart={e => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; }} onDragEnter={() => { if (drag >= 0 && drag !== i) { setOrder(move(order, drag, i)); setDrag(i); } }} onDragOver={e => { if (drag >= 0) e.preventDefault(); }} onDragEnd={() => { setDrag(-1); keep(order); }}
            className={`grid grid-cols-[auto_44px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-line py-2 md:grid-cols-[92px_44px_minmax(0,1fr)_110px_88px_auto] ${drag === i ? 'bg-marigold' : 'hover:bg-paper'} ${c.active ? '' : 'text-soft'}`}>
            <span className="flex cursor-grab items-center"><span className="w-7 text-right text-soft tabular-nums">{i + 1}</span><span className="ml-1 flex max-md:flex-col"><Button small kind="quiet" className="px-1.5! max-md:min-h-7!" disabled={i === 0 || busy} aria-label={`Move ${c.name} up`} onClick={() => keep(move(order, i, i - 1))}>↑</Button><Button small kind="quiet" className="px-1.5! max-md:min-h-7!" disabled={i === order.length - 1 || busy} aria-label={`Move ${c.name} down`} onClick={() => keep(move(order, i, i + 1))}>↓</Button></span></span>
            <Picture at={c.image} className="size-11 rounded-sm" /><div className="min-w-0"><button type="button" onClick={() => setEdit(c)} className="text-left font-medium hover:underline">{c.name}</button><p className="line-clamp-1 text-[.875rem] text-soft">{c.line}</p></div>
            <Link href={`${base}/products?category=${c.slug}`} className="link text-[.875rem] max-md:col-start-3 max-md:row-start-2">{count(inside[c.slug] ?? 0, 'product')}</Link><span className="max-md:col-start-4 max-md:row-start-1"><Switch on={c.active} busy={busy} set={v => turn(c, v)} label={`${c.name} on the site`} /></span>
            <span className="flex max-md:col-start-4 max-md:row-start-2"><Button small kind="quiet" onClick={() => setEdit(c)} className="max-md:hidden">Edit</Button><Button small kind="quiet" onClick={() => setGone(c)}>Delete</Button></span></li>))}</ol>}
      {edit && <Edit base={base} c={edit === 'new' ? null : edit} next={list.length + 1} close={() => setEdit(null)} />}{gone && <Gone c={gone} n={inside[gone.slug] ?? 0} others={list.filter(x => x !== gone)} close={() => setGone(null)} />}</>
  );
}
function Edit({ base, c, next, close }: { base: string; c: Category | null; next: number; close: () => void }) {
  const say = useSay(), [v, setV] = useState<Category>(c ?? { slug: '', name: '', line: '', order: next, image: '', drawer: '', active: true }), [own, setOwn] = useState(!!c), [bad, setBad] = useState<Problem[]>([]), [busy, go] = useTransition(), err = (f: string) => bad.find(b => b.field === f)?.message;
  return <Dialog title={c ? c.name : 'New category'} close={close}><form noValidate className="grid gap-4" onSubmit={e => { e.preventDefault(); go(async () => { const r = await saveCategoryAction(v, c?.slug ?? null); if (!r.ok) return setBad(r.problems); say(`${r.value.name} is saved.`); close(); }); }}>
    {bad.some(b => !b.field) && <Problems list={bad} />}<Text label="Name" autoFocus value={v.name} error={err('name')} set={n => setV({ ...v, name: n, slug: own ? v.slug : slugify(n) })} /><Text label="Short sentence" value={v.line} error={err('line')} set={line => setV({ ...v, line })} hint="Shown under the name." />
    <Text label="Address name" value={v.slug} error={err('slug')} spellCheck={false} set={slug => { setOwn(true); setV({ ...v, slug }); }} hint={c && c.slug !== v.slug ? 'The products move along. Links to the old address will stop working.' : `The page is /corporate-gifts/${v.slug || '...'}`} />
    <div className="grid gap-1.5"><p className="text-[.875rem] font-medium">Picture</p><PictureField base={base} max={1} label="Picture" value={v.image ? [v.image] : []} set={l => setV({ ...v, image: l[0] ?? '' })} />{err('image') && <p className="text-[.875rem] text-clay">{err('image')}</p>}</div>
    <div className="flex gap-2 pt-1"><Button kind="solid" type="submit" disabled={busy}>{busy ? 'Saving' : 'Save'}</Button><Button onClick={close}>Cancel</Button></div></form></Dialog>;
}
function Gone({ c, n, others, close }: { c: Category; n: number; others: Category[]; close: () => void }) {
  const say = useSay(), [to, setTo] = useState(''), [bad, setBad] = useState(''), [busy, go] = useTransition();
  return <Dialog title={`Delete ${c.name}?`} close={close}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); go(async () => { const r = await deleteCategoryAction(c.slug, to || null); if (!r.ok) return setBad(first(r.problems)); say(`${c.name} is deleted.${n ? ` ${count(n, 'product')} moved.` : ''}`); close(); }); }}>
    {n ? <><p>There {n === 1 ? 'is' : 'are'} still {count(n, 'product')} inside. Choose where {n === 1 ? 'it goes' : 'they go'}.</p><Pick label="Move to" value={to} set={v => { setTo(v); setBad(''); }} error={bad} options={[['', 'Choose a category'], ...others.map((o): [string, string] => [o.slug, o.name])]} /></> : <p>It is empty, so nothing else changes. This cannot be undone.</p>}{!n && bad && <p role="alert" className="text-clay">{bad}</p>}
    <div className="flex gap-2"><Button kind="danger" type="submit" disabled={busy || (n > 0 && !to)}>{n ? 'Move and delete' : 'Delete'}</Button><Button onClick={close}>Cancel</Button></div></form></Dialog>;
}
