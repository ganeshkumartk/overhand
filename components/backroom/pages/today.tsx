import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getCatalogue, getLog, listBriefs } from '@/lib/store';
import { Frame } from '../frame';
import { enter } from '../guard';
import { when } from '../time';
import { button, count } from '../look';
import { Empty, Title } from '../ui';
export const metadata: Metadata = { title: 'Today' };

export default async function Page() {
  const who = await enter(), [c, briefs, log] = await Promise.all([getCatalogue(), listBriefs(), getLog(15)]), fresh = briefs.filter(b => b.status === 'new'), b = who.base, empty = c.categories.filter(x => x.active && !c.products.some(p => p.active && p.category === x.slug)).length;
  const todo: [number, string, string, string][] = [
    [c.products.filter(p => !p.images.length).length, 'without a picture', `${b}/products?missing=picture`, 'product'], [c.products.filter(p => !p.prices.length).length, 'without a price', `${b}/products?missing=price`, 'product'],
    [c.products.filter(p => !p.active).length, 'turned off', `${b}/products?state=off`, 'product'], [empty, 'on the site with nothing inside', `${b}/categories`, 'category'],
  ];
  const H = ({ children }: { children: ReactNode }) => <h2 className="mb-3 text-[1.125rem] leading-snug">{children}</h2>;
  return (
    <Frame who={who} at=""><Title side={<><Link href={`${b}/products/new`} className={button('solid')}>Add a product</Link><Link href={`${b}/import`} className={button()}>Import a file</Link></>}>Today</Title>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section><H>{fresh.length ? `${count(fresh.length, 'new enquiry', 'new enquiries')} waiting` : 'Enquiries'}</H>
          {fresh.length ? <ul className="border-t border-line">{fresh.slice(0, 8).map(x => <li key={x.id} className="border-b border-line"><Link href={`${b}/briefs?open=${x.id}`} className="grid gap-0.5 py-3 no-underline hover:bg-mist sm:-mx-2 sm:px-2"><span className="flex flex-wrap justify-between gap-x-4"><b className="font-medium">{x.company}</b><time dateTime={x.at} className="text-[.875rem] text-soft">{when(x.at)}</time></span><span className="line-clamp-1 text-soft">{x.name}. {x.note || x.summary || 'No message.'}</span></Link></li>)}</ul>
            : <Empty title="No new enquiries"><p>When someone sends the form on the website it shows up here and under Enquiries.</p></Empty>}</section>
        <section><H>The catalogue</H><dl className="border-t border-line">{([[count(c.products.length, 'product'), `${c.products.filter(p => p.active).length} on the site`, `${b}/products`], [count(c.categories.length, 'category', 'categories'), `${c.categories.filter(x => x.active).length} on the site`, `${b}/categories`], [count(c.boxes.length, 'box', 'boxes'), `${c.boxes.filter(x => x.active).length} on the site`, `${b}/boxes`]] as const).map(([n, t, to]) => <div key={to} className="flex justify-between gap-4 border-b border-line py-2.5"><dt><Link href={to} className="link">{n}</Link></dt><dd className="text-soft tabular-nums">{t}</dd></div>)}</dl>
          <h3 className="mt-7 mb-2 text-[1rem] leading-snug">Worth a look</h3>{todo.some(t => t[0]) ? <ul className="grid gap-1.5">{todo.filter(t => t[0]).map(([n, t, to, one]) => <li key={t}><Link href={to} className="link">{count(n, one, one === 'category' ? 'categories' : undefined)} {t}</Link></li>)}</ul> : <p className="text-soft">Every product has a picture and a price.</p>}</section>
        <section className="lg:col-span-2"><H>Last changes</H>{log.length ? <ul className="border-t border-line">{log.map(l => <li key={l.id} className="grid gap-x-6 border-b border-line py-2.5 md:grid-cols-[170px_minmax(0,1fr)_120px]"><time dateTime={l.at} className="text-[.875rem] text-soft tabular-nums">{when(l.at)}</time><div className="min-w-0"><p>{l.what}</p>{l.detail && <p className="line-clamp-2 text-[.875rem] break-words text-soft">{l.detail}</p>}</div><p className="text-[.875rem] text-soft md:text-right">{l.who}</p></li>)}</ul> : <Empty title="Nothing has been changed yet"><p>Every price, product and setting that someone changes is written down here, with the old and the new value.</p></Empty>}</section>
      </div></Frame>
  );
}
