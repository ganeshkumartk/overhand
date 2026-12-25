'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { MARKS, rupees, SHELF_NAMES, SHELVES, slugify, WHO, WHO_NAMES } from '@/lib/store/rules';
import type { Mark, Product, Shelf, Who } from '@/lib/store/types';
import type { Problem } from '@/lib/store/validate';
import { saveProductAction } from './actions';
import { ModelField } from './model-field';
import { PictureField } from './picture-field';
import { Remove } from './products-table';
import { button } from './look';
import { Area, Button, Check, first, input, move, Pick, Problems, Section, Switch, Text, useLeaveWarning, useSay } from './ui';

interface Draft { slug: string; name: string; category: string; range: Product['range']; blurb: string; body: string; steps: [string, string][]; days: string; images: string[]; model: string; colours: [string, string][]; marks: Mark[]; spec: [string, string][]; tags: string; active: boolean; shelf: string; craft: string; life: string; lifeDays: string; fit: Partial<Record<Who, number>> }
const draft = (p: Product | null, category: string): Draft => p ? { ...p, steps: p.prices.map(([q, r]) => [String(q), String(r)]), days: String(p.days), spec: Object.entries(p.spec), tags: p.tags.join(', '), shelf: p.shelf ?? '', craft: p.craft ?? '', life: p.life ?? '', lifeDays: p.lifeDays === undefined ? '' : String(p.lifeDays), fit: p.fit ?? {} }
  : { slug: '', name: '', category, range: 'everyday', blurb: '', body: '', steps: [['50', ''], ['100', ''], ['500', '']], days: '10', images: [], model: '', colours: [], marks: [], spec: [['Size', ''], ['Material', '']], tags: '', active: true, shelf: '', craft: '', life: '', lifeDays: '', fit: {} };
const num = (s: string) => (s.trim() ? Number(s.replace(/[₹,\s]/g, '')) : NaN);
const product = (d: Draft) => ({ ...d, steps: undefined, prices: d.steps.filter(([, r]) => r.trim()).map(([q, r]) => [num(q), num(r)]), spec: Object.fromEntries(d.spec.filter(([k, v]) => k.trim() || v.trim())), tags: d.tags.split(',').map(t => t.trim()).filter(Boolean), days: num(d.days), lifeDays: d.lifeDays.trim() ? num(d.lifeDays) : undefined });

export function ProductForm({ base, categories, crafts, product: p, was, seen, box, shown }: { base: string; categories: [string, string][]; crafts: [string, string][]; product: Product | null; was: string | null; seen?: number; box?: string; shown?: boolean }) {
  const say = useSay(), router = useRouter(), [d, setD] = useState(() => draft(p, categories[0]?.[0] ?? '')), [saved, setSaved] = useState(() => JSON.stringify(d)), [at, setAt] = useState(seen), [bad, setBad] = useState<Problem[]>([]), [busy, go] = useTransition(), [own, setOwn] = useState(!!p), [remove, setRemove] = useState(false);
  const dirty = JSON.stringify(d) !== saved, set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD(x => ({ ...x, [k]: v })), err = (f: string) => bad.find(b => b.field === f)?.message; useLeaveWarning(dirty && !busy);
  const save = () => go(async () => {
    const sent = d, r = await saveProductAction(product(sent), was, at); if (!r.ok) { setBad(r.problems); return say(first(r.problems), true); }
    setBad([]); setSaved(JSON.stringify(sent)); setAt(r.value.updatedAt); say(was ? `${r.value.product.name} is saved.` : `${r.value.product.name} is added.`); if (r.value.product.slug !== was) router.replace(`${base}/products/${r.value.product.slug}`);
  });
  const latest = useRef(save); latest.current = save;
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); latest.current(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const original = d.range === 'original';
  return (
    <form noValidate onSubmit={e => { e.preventDefault(); save(); }}>
      <p className="mb-2 text-[.875rem]"><Link href={`${base}/products`} className="link">All products</Link></p>
      <div className="z-20 -mx-4 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-page px-4 py-3 md:sticky md:top-14 md:-mx-7 md:px-7"><h1 className="min-w-0 grow text-[1.5rem] leading-tight">{was ? p?.name : p ? 'Copy of a product' : 'New product'}</h1>
        <Switch on={d.active} set={v => set('active', v)} label="On the site" />
        <div className="flex flex-wrap items-center gap-2">{was && <><Link href={`${base}/products/new?copy=${was}`} className={button('quiet')}>Duplicate</Link><Button kind="quiet" onClick={() => setRemove(true)}>Delete</Button>{shown && <a href={`/gifts/${was}`} target="_blank" className={button()}>See it on the site</a>}</>}<Button kind="solid" type="submit" disabled={busy || (!!was && !dirty)}>{busy ? 'Saving' : was && !dirty ? 'Saved' : 'Save'}</Button></div></div>
      <Problems list={bad} />
      <div><Section title="What it is" hint="The name and short text are on every card. The long text is on the product page.">
        <div className="grid gap-4 md:grid-cols-2"><Text label="Name" value={d.name} error={err('name')} set={v => setD(x => ({ ...x, name: v, slug: own ? x.slug : slugify(v) }))} autoFocus={!was} /><Text label="Address name" value={d.slug} error={err('slug')} set={v => { setOwn(true); set('slug', v); }} hint={was && d.slug !== was ? 'Links to the old address will stop working.' : `The page is /gifts/${d.slug || '...'}`} spellCheck={false} /></div>
        <div className="grid gap-4 md:grid-cols-2"><Pick label="Category" value={d.category} set={v => set('category', v)} options={categories} error={err('category')} /><Pick label="Range" value={d.range} set={v => set('range', v as Product['range'])} options={[['everyday', 'Everyday, branded goods at market prices'], ['original', 'Original, made only by us']]} error={err('range')} /></div>
        <Area label="Short text" value={d.blurb} set={v => set('blurb', v)} error={err('blurb')} hint={`${d.blurb.length} of 240 letters`} /><Area label="Long text" value={d.body} set={v => set('body', v)} error={err('body')} hint="Leave an empty line to start a new paragraph." />
      </Section>
      <Section id="prices" title="Prices" hint="Rupees for one piece before GST. The first quantity is the smallest order. A bigger order costs the same or less for each piece.">
        <Steps value={d.steps} set={v => set('steps', v)} error={err('prices')} /><Text className="max-w-[260px]" label="Working days for the smallest order" inputMode="numeric" value={d.days} set={v => set('days', v)} error={err('days')} />
      </Section>
      <Section title="Pictures" hint="The first is the main picture. Square ones of at least 1600 pixels look best. Only use pictures you have the right to use."><PictureField base={base} value={d.images} set={v => set('images', v)} />{err('images') && <p className="text-[.875rem] text-clay">{err('images')}</p>}</Section>
      <Section title="3D model" hint="Visitors can turn it and try their logo on it in the studio. Leave it empty if there is none."><ModelField base={base} value={d.model} set={v => set('model', v)} colours={d.colours} /></Section>
      <Section title="Colours" hint="Leave this empty if there is only one."><Colours value={d.colours} set={v => set('colours', v)} error={err('colours')} /></Section>
      <Section title="Marks" hint="The ways a logo can go on this product."><fieldset><legend className="sr-only">Marks</legend><div className="grid gap-x-4 sm:grid-cols-2 xl:grid-cols-3">{MARKS.map(m => <Check key={m} label={m} checked={d.marks.includes(m)} onChange={e => set('marks', e.target.checked ? MARKS.filter(x => x === m || d.marks.includes(x)) : d.marks.filter(x => x !== m))} />)}</div></fieldset></Section>
      <Section title="Facts" hint="Size, material, capacity and the like. They make up the table on the product page."><Facts value={d.spec} set={v => set('spec', v)} error={err('spec')} /></Section>
      <Section title="Search words" hint="Other words people may look for."><Text label="Tags" value={d.tags} set={v => set('tags', v)} error={err('tags')} hint="Put a comma between them, for example travel, gym." /></Section>
      <Section title="Boxes and finder" hint={original ? 'Originals sit on one of three shelves. A gift box takes one piece from each.' : 'Only needed if this product may go into a gift box.'}>
        <div className="grid gap-4 md:grid-cols-2"><Pick label="Shelf" value={d.shelf} set={v => set('shelf', v)} error={err('shelf')} options={[['', original ? 'Choose a shelf' : 'None'], ...SHELVES.map((s): [Shelf, string] => [s, SHELF_NAMES[s]])]} hint={box ? `It is part of the box ${box}.` : undefined} /><Pick label="Craft" value={d.craft} set={v => set('craft', v)} error={err('craft')} options={[['', 'None'], ...crafts, ...(d.craft && !crafts.some(c => c[0] === d.craft) ? [[d.craft, d.craft] as [string, string]] : [])]} />
          <Text label="How long it lasts, in words" value={d.life} set={v => set('life', v)} error={err('life')} placeholder="About a month" /><Text label="The same in days" inputMode="numeric" value={d.lifeDays} set={v => set('lifeDays', v)} error={err('lifeDays')} hint="Used to compare gifts in the finder." /></div>
        <fieldset><legend className="mb-2 text-[.875rem] font-medium">Who it suits, from 0 for not at all to 10 for made for them</legend><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{WHO.map(w => <label key={w} className="grid gap-1 text-[.8125rem] text-soft">{WHO_NAMES[w]}<input type="number" min={0} max={10} value={d.fit[w] ?? 0} onChange={e => set('fit', { ...d.fit, [w]: Number(e.target.value) })} className={`${input} text-ink`} /></label>)}</div>{err('fit') && <p className="mt-1.5 text-[.875rem] text-clay">{err('fit')}</p>}</fieldset>
      </Section></div>
      <div className="flex items-center gap-4 border-t border-line pt-6"><Button kind="solid" type="submit" disabled={busy || (!!was && !dirty)}>{busy ? 'Saving' : 'Save'}</Button><p className="text-[.875rem] text-soft max-md:hidden">Ctrl S or Cmd S saves too.</p></div>
      {remove && was && p && <Remove chosen={[{ slug: was, name: p.name }]} used={box ? { [was]: box } : {}} close={ok => { setRemove(false); if (ok) { setSaved(JSON.stringify(d)); router.replace(`${base}/products`); } }} />}
    </form>
  );
}
function Steps({ value, set, error }: { value: [string, string][]; set: (v: [string, string][]) => void; error?: string }) {
  const box = useRef<HTMLDivElement>(null), next = () => { const last = Number(value.at(-1)?.[0]) || 25; set([...value, [String(last * 2), '']]); requestAnimationFrame(() => [...box.current!.querySelectorAll<HTMLInputElement>('input[data-q]')].at(-1)?.select()); }, low = num(value.at(-1)?.[1] ?? ''), high = num(value[0]?.[1] ?? '');
  return (
    <div ref={box} className="max-w-[460px]"><table className="w-full border-collapse"><thead><tr className="text-left text-[.875rem]"><th className="pb-1.5 font-medium">From this many pieces</th><th className="pb-1.5 pl-3 font-medium">Price for one, in rupees</th><td /></tr></thead><tbody>{value.map(([q, r], i) => (
      <tr key={i}><td className="py-1"><input data-q inputMode="numeric" aria-label={`Quantity ${i + 1}`} value={q} onChange={e => set(value.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} className={`${input} text-right tabular-nums`} /></td><td className="py-1 pl-3"><input inputMode="decimal" aria-label={`Price ${i + 1}`} value={r} onChange={e => set(value.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} onKeyDown={e => { if (e.key === 'Enter' && i === value.length - 1) { e.preventDefault(); next(); } }} className={`${input} text-right tabular-nums`} /></td><td className="w-20 pl-1"><Button small kind="quiet" aria-label={`Remove step ${i + 1}`} onClick={() => set(value.filter((_, j) => j !== i))}>Remove</Button></td></tr>))}</tbody></table>
      <div className="mt-2 flex flex-wrap items-center gap-3"><Button small onClick={next}>Add a step</Button>{low > 0 && high > 0 && <span className="text-[.875rem] text-soft">Shown as {rupees(low)}{low !== high && ` to ${rupees(high)}`}, from {value[0][0]} pieces</span>}</div>{error && <p className="mt-2 text-[.875rem] text-clay">{error}</p>}</div>
  );
}
function Colours({ value, set, error }: { value: [string, string][]; set: (v: [string, string][]) => void; error?: string }) {
  return <div className="grid max-w-[560px] gap-2">{value.map(([n, h], i) => <div key={i} className="flex items-center gap-2"><input type="color" aria-label={`Colour ${i + 1}`} value={/^#[0-9a-f]{6}$/i.test(h) ? h : '#888888'} onChange={e => set(value.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-edge bg-paper p-1" /><input aria-label={`Name of colour ${i + 1}`} placeholder="Name" value={n} onChange={e => set(value.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} className={input} /><input aria-label={`Hex value of colour ${i + 1}`} value={h} spellCheck={false} onChange={e => set(value.map((x, j) => (j === i ? [x[0], e.target.value.trim()] : x)))} className={`${input} w-28! shrink-0 tabular-nums`} />
    <span className="flex shrink-0"><Button small kind="quiet" className="px-1.5!" disabled={i === 0} aria-label={`Move ${n || 'colour'} up`} onClick={() => set(move(value, i, i - 1))}>↑</Button><Button small kind="quiet" className="px-1.5!" aria-label={`Remove ${n || 'colour'}`} onClick={() => set(value.filter((_, j) => j !== i))}>Remove</Button></span></div>)}
    <div><Button small onClick={() => set([...value, ['', '#222222']])}>Add a colour</Button></div>{error && <p className="text-[.875rem] text-clay">{error}</p>}</div>;
}
function Facts({ value, set, error }: { value: [string, string][]; set: (v: [string, string][]) => void; error?: string }) {
  return <div className="grid max-w-[640px] gap-2">{value.map(([k, v], i) => <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2"><input aria-label={`Name of fact ${i + 1}`} placeholder="Size" value={k} onChange={e => set(value.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} className={input} /><input aria-label={`Value of fact ${i + 1}`} placeholder="A5" value={v} onChange={e => set(value.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} className={input} /><span className="flex"><Button small kind="quiet" className="px-1.5!" disabled={i === 0} aria-label={`Move ${k || 'fact'} up`} onClick={() => set(move(value, i, i - 1))}>↑</Button><Button small kind="quiet" className="px-1.5!" aria-label={`Remove ${k || 'fact'}`} onClick={() => set(value.filter((_, j) => j !== i))}>Remove</Button></span></div>)}
    <div><Button small onClick={() => set([...value, ['', '']])}>Add a fact</Button></div>{error && <p className="text-[.875rem] text-clay">{error}</p>}</div>;
}
