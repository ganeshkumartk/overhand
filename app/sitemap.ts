import type { MetadataRoute } from 'next';
import { drawers, shop } from '@/lib/data';
import { GUIDES } from '@/lib/guides';
import { OCCASIONS } from '@/lib/occasions';
import { SEASONS } from '@/lib/seasons';
import { SITE } from '@/lib/site';
export const dynamic = 'force-static';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const s = await shop(), d = await drawers(), top = ['', '/gifts', '/originals', '/boxes', '/occasions', '/finder', '/studio', '/prices', '/startups', '/quote', '/seasons', '/bulk-orders', '/corporate-gifts-bangalore', '/craft', '/how-it-works', '/guides', '/questions', '/about', '/contact', '/delivery-and-returns', '/privacy', '/terms'];
  return [...top, ...SEASONS.map(x => `/seasons/${x.slug}`), ...d.map(c => `/corporate-gifts/${c.slug}`), ...OCCASIONS.map(o => `/occasions/${o.slug}`), ...s.boxes.map(b => `/boxes/${b.slug}`), ...s.products.map(g => `/gifts/${g.slug}`), ...GUIDES.map(g => `/guides/${g.slug}`)].map(p => ({ url: SITE.domain + p, lastModified: SITE.updated }));
}
