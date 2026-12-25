import type { Metadata } from 'next';
import { Frame } from '../frame';
import { enter } from '../guard';
import { Importer } from '../importer';
import { CATEGORY_COLUMNS, PRODUCT_COLUMNS, type Column } from '@/lib/store/sheet';
import { button } from '../look';
import { Title } from '../ui';
export const metadata: Metadata = { title: 'Import and export' };
const NEED = { always: 'Yes', new: 'For new ones', no: 'No' };
const Columns = ({ list }: { list: Column[] }) => (
  <table className="w-full border-collapse text-[.875rem] max-md:block"><thead className="max-md:hidden"><tr className="border-b border-ink text-left"><th className="py-2 pr-4 font-medium">Column</th><th className="w-28 py-2 pr-4 font-medium">Needed</th><th className="py-2 pr-4 font-medium">What goes in it</th><th className="py-2 font-medium">Example</th></tr></thead>
    <tbody className="max-md:block">{list.map(c => <tr key={c.key} className="border-b border-line align-top max-md:grid max-md:gap-0.5 max-md:py-2.5"><th scope="row" className="py-2 pr-4 text-left font-medium max-md:p-0">{c.key}</th><td className={`py-2 pr-4 max-md:p-0 ${c.need === 'no' ? 'text-soft' : ''}`}><span className="md:hidden">Needed: </span>{NEED[c.need]}</td><td className="max-w-[52ch] py-2 pr-4 max-md:p-0">{c.what}</td><td className="py-2 break-words text-soft max-md:p-0">{c.example && <><span className="md:hidden">Example: </span>{c.example}</>}</td></tr>)}</tbody></table>
);
export default async function Page() {
  const who = await enter(), get = (what: string, text: string) => <a href={`${who.base}/export?what=${what}`} className={button('line', true)} download>{text}</a>;
  return <Frame who={who} at="import"><Title>Import and export</Title>
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]"><Importer base={who.base} />
      <aside className="grid content-start gap-6 lg:row-start-1 lg:col-start-2"><div><h2 className="mb-2 text-[1.125rem] leading-snug">Start from a template</h2><p className="mb-3 text-soft">The empty one has only the column names. The filled one shows how each cell is written.</p><div className="flex flex-wrap gap-2">{get('template', 'Empty CSV')}{get('example', 'Filled CSV')}{get('example-json', 'Example JSON')}{get('categories-template', 'Categories CSV')}</div></div>
        <div><h2 className="mb-2 text-[1.125rem] leading-snug">Export what is here now</h2><p className="mb-3 text-soft">Change it in a spreadsheet and import it again. Only the cells you changed will be different.</p><div className="flex flex-wrap gap-2">{get('products', 'Products CSV')}{get('categories', 'Categories CSV')}{get('json', 'Everything as JSON')}</div></div></aside></div>
    <section className="mt-14"><h2 className="mb-2 text-[1.375rem] leading-snug">Columns for products</h2><p className="mb-4 max-w-[75ch] text-soft">The first row holds these names, in any order. A column that is not in the file leaves the old value alone. A column that is there with an empty cell empties that field, except for days, range and active. Put a bar between several values in one cell. JSON uses the same names, and also takes lists and numbers as in the example.</p><Columns list={PRODUCT_COLUMNS} /></section>
    <section className="mt-12"><h2 className="mb-2 text-[1.375rem] leading-snug">Columns for categories</h2><p className="mb-4 max-w-[75ch] text-soft">A file with these columns is recognised by itself.</p><Columns list={CATEGORY_COLUMNS} /></section></Frame>;
}
