import Link from 'next/link';
import { Photo } from './photo';

/** Three linked pictures laid out like the inside of the box. */
export const TrayLinks = ({ cells }: { cells: { href: string; img: string; alt?: string; title: string; sub?: string; text: string }[] }) => (
  <div className="tray">{cells.map((c, i) => (
    <Link key={c.href} href={c.href} className="group grid grid-rows-[1fr_auto]">
      <Photo name={c.img} alt={c.alt} sizes={i ? '(max-width:800px) 100vw, 40vw' : '(max-width:800px) 100vw, 56vw'} frame={i ? 'aspect-16/8.5' : 'min-h-80 max-md:aspect-4/3'} />
      <span className="block p-[clamp(20px,2.2vw,34px)]"><h3>{c.title}</h3>{c.sub && <span className="mt-1 block text-soft">{c.sub}</span>}<span className="mt-2 block max-w-[58ch]">{c.text}</span></span>
    </Link>))}</div>
);
