import type { Metadata } from 'next';
import type { Product, Settings } from './store/types';
import { SITE } from './site';
/** Title, description, canonical address and share picture for one page. */
export const meta = (path: string, title: string, description: string, extra: Metadata = {}): Metadata => ({
  title, description, alternates: { canonical: path }, openGraph: { type: 'website', siteName: SITE.name, locale: 'en_IN', title, description, url: path, images: extra.openGraph?.images ?? ['/og.jpg'] }, ...(extra.robots ? { robots: extra.robots } : {}),
});
export const orgLd = (s: Settings) => ({ '@type': 'OnlineStore', '@id': `${SITE.domain}/#org`, name: s.name, url: SITE.domain, email: s.email, telephone: s.phone, logo: `${SITE.domain}/icon.svg`, address: { '@type': 'PostalAddress', addressLocality: s.city, addressCountry: 'IN' }, areaServed: { '@type': 'Country', name: 'India' } });
export const faqLd = (items: string[][]) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
export const listLd = (name: string, items: [string, string][]) => ({ '@type': 'ItemList', name, itemListElement: items.map(([n, path], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: SITE.domain + path })) });
/** address of a picture for share cards and structured data */
export const imageUrl = (name: string) => (/^https:/.test(name) ? name : SITE.domain + (name.startsWith('/') ? name : `/img/${name}-960.webp`));
export const productLd = (p: Pick<Product, 'slug' | 'name' | 'blurb' | 'body' | 'prices'>, image: string, category: string) => ({ '@type': 'Product', name: p.name, description: `${p.blurb} ${p.body}`.trim(), sku: `OH-${p.slug}`, brand: { '@type': 'Brand', name: SITE.name }, category, ...(image && { image: imageUrl(image) }), url: `${SITE.domain}/gifts/${p.slug}`, offers: { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: Math.min(...p.prices.map(x => x[1])), highPrice: Math.max(...p.prices.map(x => x[1])), offerCount: p.prices.length, availability: 'https://schema.org/MadeToOrder' } });
