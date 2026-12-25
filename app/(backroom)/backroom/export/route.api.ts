import { allowRead } from '@/components/backroom/guard';
import { getCatalogue, listBriefs } from '@/lib/store';
import { writeCsv } from '@/lib/store/csv';
import { catalogueJson, categoriesCsv, CATEGORY_COLUMNS, EXAMPLES, PRODUCT_COLUMNS, productsCsv } from '@/lib/store/sheet';

const file = (name: string, text: string) => new Response(text, { headers: { 'Content-Type': name.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'private, no-store' } });
export async function GET(req: Request) {
  if (!(await allowRead())) return new Response('Sign in first', { status: 401 });
  const day = new Date().toISOString().slice(0, 10), what = new URL(req.url).searchParams.get('what');
  if (what === 'template') return file('products-template.csv', writeCsv([PRODUCT_COLUMNS.map(c => c.key)]));
  if (what === 'categories-template') return file('categories-template.csv', writeCsv([CATEGORY_COLUMNS.map(c => c.key)]));
  if (what === 'example') return file('products-example.csv', productsCsv(EXAMPLES));
  if (what === 'example-json') return file('products-example.json', catalogueJson({ categories: [], products: EXAMPLES }));
  if (what === 'briefs') return file(`briefs-${day}.csv`, writeCsv([['sent', 'status', 'name', 'company', 'email', 'phone', 'note', 'summary', 'occasion', 'people', 'ceiling each', 'needed by', 'quoted each', 'quoted extras'], ...(await listBriefs()).map(b => [b.at, b.status, b.name, b.company, b.email, b.phone, b.note, b.summary, b.wish?.season ?? '', String(b.wish?.people ?? ''), String(b.wish?.budget ?? ''), b.wish?.by ?? '', String(b.offer?.each ?? ''), String(b.offer?.extras ?? '')])]));
  const c = await getCatalogue();
  if (what === 'products') return file(`products-${day}.csv`, productsCsv(c.products));
  if (what === 'categories') return file(`categories-${day}.csv`, categoriesCsv(c.categories));
  if (what === 'json') return file(`catalogue-${day}.json`, catalogueJson(c));
  return new Response('Not found', { status: 404 });
}
