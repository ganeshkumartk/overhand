import { POLICY } from '@/lib/help';
import { shop } from '@/lib/data';
import { Crumbs } from './ui';
export async function Policy({ id }: { id: string }) { const p = POLICY[id], { email } = (await shop()).settings; return <><Crumbs trail={[[p.name]]} /><section className="wrap pt-2.5 pb-band"><div className="prose"><h1>{p.name}</h1><div className="prose" dangerouslySetInnerHTML={{ __html: p.html.replace('{{EMAIL}}', `<a href="mailto:${email}">${email}</a>`) }} /></div></section></>; }
