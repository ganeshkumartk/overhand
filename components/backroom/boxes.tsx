'use client';
import { useState, useTransition } from 'react';
import { CLOTHS, rupees, SHELF_NAMES, SHELVES, slugify } from '@/lib/store/rules';
import type { GiftBox, Shelf } from '@/lib/store/types';
import type { Problem } from '@/lib/store/validate';
import { deleteBoxAction, saveBoxAction } from './actions';
import { Area, Button, Dialog, Empty, first, Pick, Picture, Problems, Switch, Text, Title, useSay } from './ui';

export interface Piece { slug: string; name: string; shelf: Shelf; image: string; active: boolean; price: number }
const Swatch = ({ c }: { c: string }) => <span aria-hidden className="inline-block size-4 shrink-0 rounded-sm border border-edge" style={{ background: CLOTHS[c] }} />;
export function Boxes({ boxes, pieces, occasions, boxPrice }: { boxes: GiftBox[]; pieces: Piece[]; occasions: [string, string][]; boxPrice: number }) {
  const say = useSay(), [edit, setEdit] = useState<GiftBox | 'new' | null>(null), [gone, setGone] = useState<GiftBox | null>(null), [busy, go] = useTransition(), by = new Map(pieces.map(p => [p.slug, p]));
  const turn = (b: GiftBox, active: boolean) => go(async () => { const r = await saveBoxAction({ ...b, active }, b.slug); if (r.ok) say(`${b.name} is ${active ? 'on' : 'off'}.`); else say(first(r.problems), true); });
  return (
    <><Title side={<Button kind="solid" onClick={() => setEdit('new')}>Add a box</Button>}>Boxes</Title><p className="mb-5 max-w-[70ch] text-soft">Each box holds three pieces, one from each shelf. A box is hidden on the site while one of its pieces is off.</p>
      {!boxes.length ? <Empty title="There are no boxes yet"><p>Add one with the button above. You need at least one product on each of the three shelves.</p></Empty> :
        <ul className="border-t border-ink">{boxes.map(b => { const l = b.items.map(i => by.get(i)), off = l.filter(p => p && !p.active); return (
          <li key={b.slug} className={`grid items-center gap-x-6 gap-y-3 border-b border-line py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_150px_auto] ${b.active ? '' : 'text-soft'}`}>
            <div><button type="button" onClick={() => setEdit(b)} className="text-left text-[1.0625rem] font-medium hover:underline">{b.name}</button><p className="text-[.875rem] text-soft">{b.line}</p>{off.length > 0 && <p className="mt-1 text-[.875rem] text-clay">Hidden, because {off[0]!.name} is off.</p>}</div>
            <ul className="grid grid-cols-3 gap-3">{l.map((p, i) => <li key={i} className="flex items-center gap-2 text-[.875rem] leading-snug max-sm:grid max-sm:content-start max-sm:justify-items-start"><Picture at={p?.image ?? ''} className="size-12 shrink-0 rounded-sm" />{p?.name ?? 'Missing'}</li>)}</ul>
            <div className="grid gap-1 text-[.875rem] max-lg:flex max-lg:gap-5"><span className="inline-flex items-center gap-2"><Swatch c={b.cloth} />{b.cloth} cloth</span><span className="inline-flex items-center gap-2"><Swatch c={b.lining} />{b.lining} lining</span></div>
            <div className="flex items-center gap-1"><Switch on={b.active} busy={busy} set={v => turn(b, v)} label={`${b.name} on the site`} /><Button small kind="quiet" onClick={() => setEdit(b)}>Edit</Button><Button small kind="quiet" onClick={() => setGone(b)}>Delete</Button></div></li>); })}</ul>}
      {edit && <Edit b={edit === 'new' ? null : edit} pieces={pieces} occasions={occasions} boxPrice={boxPrice} close={() => setEdit(null)} />}
      {gone && <Dialog title={`Delete ${gone.name}?`} close={() => setGone(null)}><p>This cannot be undone. The three products inside stay as they are.</p><div className="mt-5 flex gap-2"><Button kind="danger" disabled={busy} onClick={() => go(async () => { const r = await deleteBoxAction(gone.slug); if (r.ok) { say(`${gone.name} is deleted.`); setGone(null); } else say(first(r.problems), true); })}>Delete</Button><Button onClick={() => setGone(null)}>Cancel</Button></div></Dialog>}</>
  );
}
function Edit({ b, pieces, occasions, boxPrice, close }: { b: GiftBox | null; pieces: Piece[]; occasions: [string, string][]; boxPrice: number; close: () => void }) {
  const say = useSay(), [v, setV] = useState<GiftBox>(b ?? { slug: '', name: '', items: ['', '', ''], line: '', why: '', occasion: '', cloth: 'cocoa', lining: 'shell', active: true }), [own, setOwn] = useState(!!b), [bad, setBad] = useState<Problem[]>([]), [busy, go] = useTransition();
  const err = (f: string) => bad.find(x => x.field === f)?.message, cloths = Object.keys(CLOTHS).map((c): [string, string] => [c, c[0].toUpperCase() + c.slice(1)]), chosen = v.items.map(i => pieces.find(p => p.slug === i)), sum = chosen.reduce((n, p) => n + (p?.price ?? 0), boxPrice);
  return <Dialog wide title={b ? b.name : 'New box'} close={close}><form noValidate className="grid gap-4" onSubmit={e => { e.preventDefault(); go(async () => { const r = await saveBoxAction(v, b?.slug ?? null); if (!r.ok) return setBad(r.problems); say(`${r.value.name} is saved.`); close(); }); }}>
    {bad.some(x => !x.field) && <Problems list={bad} />}
    <div className="grid gap-4 md:grid-cols-2"><Text label="Name" autoFocus value={v.name} error={err('name')} set={n => setV({ ...v, name: n, slug: own ? v.slug : slugify(n) })} /><Text label="Address name" value={v.slug} error={err('slug')} spellCheck={false} set={slug => { setOwn(true); setV({ ...v, slug }); }} hint={`The page is /boxes/${v.slug || '...'}`} /></div>
    <fieldset className="grid gap-3 md:grid-cols-3"><legend className="sr-only">The three pieces</legend>{SHELVES.map((s, i) => <div key={s} className="grid grid-cols-[56px_minmax(0,1fr)] items-end gap-2"><Picture at={chosen[i]?.image ?? ''} className="size-14 rounded-sm" /><Pick label={SHELF_NAMES[s]} value={v.items[i]} set={x => setV({ ...v, items: v.items.map((y, j) => (j === i ? x : y)) as GiftBox['items'] })} options={[['', 'Choose a piece'], ...pieces.filter(p => p.shelf === s).map((p): [string, string] => [p.slug, p.active ? p.name : `${p.name} (off)`])]} /></div>)}</fieldset>
    {err('items') ? <p className="text-[.875rem] text-clay">{err('items')}</p> : <p className="text-[.875rem] text-soft">About {rupees(sum)} for one box at the smallest order, with {rupees(boxPrice)} for the box itself.</p>}
    <Text label="Short line" value={v.line} error={err('line')} set={line => setV({ ...v, line })} /><Area label="Why these three" value={v.why} error={err('why')} set={why => setV({ ...v, why })} />
    <div className="grid gap-4 sm:grid-cols-3"><Pick label="Cloth outside" value={v.cloth} set={cloth => setV({ ...v, cloth })} options={cloths} error={err('cloth')} hint={<span className="inline-flex items-center gap-2"><Swatch c={v.cloth} />{v.cloth}</span>} /><Pick label="Lining inside" value={v.lining} set={lining => setV({ ...v, lining })} options={cloths} error={err('lining')} hint={<span className="inline-flex items-center gap-2"><Swatch c={v.lining} />{v.lining}</span>} /><Pick label="Occasion" value={v.occasion} set={occasion => setV({ ...v, occasion })} error={err('occasion')} options={[['', 'None'], ...occasions]} /></div>
    <div className="flex items-center gap-2 pt-1"><Button kind="solid" type="submit" disabled={busy}>{busy ? 'Saving' : 'Save'}</Button><Button onClick={close}>Cancel</Button></div></form></Dialog>;
}
