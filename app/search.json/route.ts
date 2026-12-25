import { brief, shop } from '@/lib/data';
export const dynamic = 'force-static';
/** A light index of everything on sale. The cabinet search and the visitor's list read it when they need it. */
export async function GET() {
  const s = await shop();
  return Response.json(s.products.map(p => { const { slug, name, category, range, prices, days, image, tags, shelf } = brief(p); return { slug, name, category, range, prices, days, image, tags, shelf }; }));
}
