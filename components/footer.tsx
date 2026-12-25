import Link from 'next/link';
import type { Drawer } from '@/lib/data';
import { OCCASIONS } from '@/lib/occasions';
import type { Settings } from '@/lib/store/types';
import { Knot } from './mark';

const COLUMNS: [string, [string, string][]][] = [
  ['Made only by us', [['/originals', 'Originals'], ['/boxes', 'Ready boxes'], ['/studio', '3D studio'], ['/craft', 'Craft and makers'], ['/seasons', 'Festive seasons'], ['/finder', 'Help me choose']]],
  ['Occasions', OCCASIONS.slice(0, 6).map(o => [`/occasions/${o.slug}`, o.name])],
  ['For companies', [['/startups', 'Teams of 10 to 50'], ['/bulk-orders', 'Bulk orders'], ['/prices', 'Prices'], ['/how-it-works', 'How it works'], ['/corporate-gifts-bangalore', 'Bengaluru'], ['/guides', 'Guides']]],
  ['Help', [['/quote', 'Get a quote'], ['/track', 'Follow my enquiry'], ['/questions', 'Questions'], ['/contact', 'Write to us'], ['/about', 'About'], ['/delivery-and-returns', 'Delivery and returns']]],
];
export const Footer = ({ settings: s, drawers }: { settings: Settings; drawers: Drawer[] }) => (
  <footer className="on-dark bg-cocoa">
    <div className="wrap pt-[clamp(56px,7vw,96px)] pb-9">
      <nav aria-label="All categories" className="mb-14 flex flex-wrap gap-x-6 gap-y-2 border-b border-line pb-10 font-display text-[clamp(1.15rem,1.9vw,1.6rem)]/tight tracking-tight">{drawers.map(d => <Link key={d.slug} href={`/corporate-gifts/${d.slug}`} className="marker hover:text-ink">{d.name}</Link>)}</nav>
      <div className="mb-14 grid grid-cols-2 gap-x-7 gap-y-9 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div className="col-span-full lg:col-span-1"><Knot className="mb-5 h-24 w-auto text-marigold" /><p className="max-w-[34ch]">An overhand knot is the first knot anyone learns. We tie one on every box we pack.</p>
          <p className="mt-4"><a href={`mailto:${s.email}`} className="hover:underline">{s.email}</a><br /><a href={`tel:${s.phone.replace(/ /g, '')}`} className="hover:underline">{s.phone}</a><br />{s.city}, India</p></div>
        {COLUMNS.map(([t, l]) => <div key={t}><h2 className="mb-2.5 font-sans text-body font-medium tracking-normal text-soft">{t}</h2><ul>{l.map(([href, n]) => <li key={href}><Link href={href} className="block py-1 hover:underline">{n}</Link></li>)}</ul></div>)}
      </div>
      <div className="flex flex-wrap gap-x-7 gap-y-2 border-t border-line pt-5 text-small text-soft"><span className="mr-auto">© 2026 {s.name}</span>{[['/photo-credits', 'Pictures'], ['/privacy', 'Privacy'], ['/terms', 'Terms']].map(([h, n]) => <Link key={h} href={h} className="hover:underline">{n}</Link>)}</div>
    </div>
  </footer>
);
