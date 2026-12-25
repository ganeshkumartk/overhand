import { SiteFrame } from '@/components/site-frame';
import { ButtonLink } from '@/components/ui';
export const metadata = { title: 'Page not found', robots: { index: false } };
export default function NotFound() { return <SiteFrame><section className="wrap py-band"><h1>This drawer is empty</h1><p className="my-7 text-lead">The page has moved or the address has a typo.</p><div className="flex flex-wrap gap-3"><ButtonLink href="/">Go home</ButtonLink><ButtonLink kind="line" href="/gifts">See all gifts</ButtonLink></div></section></SiteFrame>; }
