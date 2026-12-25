import type { Metadata } from 'next';
import { listBriefs } from '@/lib/store';
import { Briefs } from '../briefs';
import { Frame } from '../frame';
import { enter } from '../guard';
import { button } from '../look';
import { Title } from '../ui';
export const metadata: Metadata = { title: 'Enquiries' };
export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string | string[] }> }) {
  const who = await enter(), { open } = await searchParams, l = await listBriefs();
  return <Frame who={who} at="briefs"><Title side={l.length > 0 && <a href={`${who.base}/export?what=briefs`} className={button()}>Download as CSV</a>}>Enquiries</Title><Briefs list={l} start={typeof open === 'string' ? open : ''} /></Frame>;
}
