import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { JsonLd } from './json-ld';
import { SITE } from '@/lib/site';

const base = 'inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-md border px-6 py-3 text-center font-medium leading-tight no-underline transition active:scale-[.985] disabled:opacity-50';
const look = {
  solid: 'border-ink bg-ink text-white hover:bg-cocoa in-[.on-dark]:border-page in-[.on-dark]:bg-page in-[.on-dark]:text-ink in-[.on-dark]:hover:bg-shell',
  line: 'border-ink hover:bg-cocoa/10 in-[.on-dark]:border-[#8a776a] in-[.on-dark]:hover:bg-white/10',
};
type Look = keyof typeof look;
export const ButtonLink = ({ kind = 'solid', className = '', ...p }: ComponentProps<typeof Link> & { kind?: Look }) => <Link {...p} className={`${base} ${look[kind]} ${className}`} />;
export const Button = ({ kind = 'solid', className = '', ...p }: ComponentProps<'button'> & { kind?: Look }) => <button type="button" {...p} className={`${base} ${look[kind]} ${className}`} />;
export const chip = 'inline-flex min-h-11 items-center rounded-md border border-edge px-4 py-2 no-underline transition hover:border-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-white aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white';

export const Head = ({ children, lead, as: As = 'h2' }: { children: ReactNode; lead?: ReactNode; as?: 'h1' | 'h2' }) => (
  <div className="mb-[clamp(28px,4vw,52px)] grid max-w-3xl gap-3.5"><As>{children}</As>{lead && <p className="text-lead">{lead}</p>}</div>
);
export const Rows = ({ rows, className = '' }: { rows: [ReactNode, ReactNode][]; className?: string }) => (
  <dl className={`border-t border-line ${className}`}>{rows.map(([k, v], i) => <div key={i} className="flex items-baseline justify-between gap-5 border-b border-line py-3.5"><dt className="text-soft">{k}</dt><dd className="text-right tabular-nums">{v}</dd></div>)}</dl>
);
export const Faq = ({ items }: { items: [string, string][] | string[][] }) => (
  <div className="border-t border-line">{items.map(([q, a]) => (
    <details key={q} className="group border-b border-line">
      <summary className="relative list-none py-4.5 pr-10 font-display text-h4 [&::-webkit-details-marker]:hidden">{q}
        <span aria-hidden className="absolute top-1/2 right-1.5 size-3.5 -translate-y-1/2 transition-[rotate] before:absolute before:top-1/2 before:h-[1.5px] before:w-full before:bg-ink after:absolute after:left-1/2 after:h-full after:w-[1.5px] after:-translate-x-1/2 after:bg-ink group-open:rotate-45" /></summary>
      <p className="max-w-[62ch] pr-10 pb-6">{a}</p>
    </details>))}</div>
);
export function Crumbs({ trail }: { trail: [string, string?][] }) {
  const all: [string, string?][] = [['Home', '/'], ...trail];
  return (
    <nav aria-label="Breadcrumb" className="wrap">
      <ol className="flex flex-wrap gap-x-2.5 gap-y-1 py-4.5 text-small text-soft">{all.map(([n, href], i) => <li key={n} className="not-first:before:mr-2.5 not-first:before:text-edge not-first:before:content-['/']">{href ? <Link href={href} className="hover:underline">{n}</Link> : <span aria-current="page">{n}</span>}</li>)}</ol>
      <JsonLd data={{ '@type': 'BreadcrumbList', itemListElement: all.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(href && { item: SITE.domain + (href === '/' ? '' : href) }) })) }} />
    </nav>
  );
}
export const Closing = ({ title = 'Not sure yet? Answer five questions.', text = 'It takes about a minute. You get three boxes that fit the people, the number and the money, with reasons.' }) => (
  <section className="bg-shell"><div className="wrap grid items-center gap-x-[clamp(28px,5vw,88px)] gap-y-7 py-band md:grid-cols-2"><h2>{title}</h2><div><p className="text-lead">{text}</p><div className="mt-6 flex flex-wrap gap-3"><ButtonLink href="/finder">Help me choose</ButtonLink><ButtonLink kind="line" href="/contact">Write to us</ButtonLink></div></div></div></section>
);
/** Two columns that stack on small screens. */
export const Split = ({ children, wide, top, className = '' }: { children: ReactNode; wide?: boolean; top?: boolean; className?: string }) => (
  <div className={`grid gap-x-[clamp(28px,5vw,88px)] gap-y-7 *:min-w-0 ${wide ? 'lg:grid-cols-[1.3fr_1fr]' : 'md:grid-cols-2'} ${top ? 'items-start' : 'items-center'} ${className}`}>{children}</div>
);
