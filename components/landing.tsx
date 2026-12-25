import type { ReactNode } from 'react';
import { Photo } from './photo';
import { ButtonLink, Crumbs, Split } from './ui';
/** Opening of a page made for one kind of buyer. */
export const Landing = ({ crumb, img, title, lead, text, actions }: { crumb: string; img: string; title: string; lead: string; text: ReactNode; actions: [string, string][] }) => (
  <><Crumbs trail={[[crumb]]} /><section className="wrap"><Split wide><Photo name={img} eager sizes="(max-width:1024px) 100vw, 56vw" frame="aspect-5/4 rounded-md" /><div><h1 className="text-[clamp(2rem,3.7vw,3.2rem)]">{title}</h1><p className="mt-5 text-lead">{lead}</p><p className="mt-4">{text}</p><div className="mt-6 flex flex-wrap gap-3">{actions.map(([href, n], i) => <ButtonLink key={href} href={href} kind={i ? 'line' : 'solid'}>{n}</ButtonLink>)}</div></div></Split></section></>
);
export const Three = ({ items }: { items: [string, string][] }) => <section className="on-dark bg-cocoa"><div className="wrap grid gap-x-[clamp(18px,3vw,48px)] gap-y-8 py-band md:grid-cols-3">{items.map(([h, t]) => <div key={h}><h3>{h}</h3><p className="mt-3 text-soft">{t}</p></div>)}</div></section>;
