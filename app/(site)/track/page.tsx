import { Tracker } from '@/components/tracker';

export const metadata = { title: 'Follow your enquiry', robots: { index: false, follow: false } };
export default function Page() { return <section className="wrap py-[clamp(32px,5vw,64px)] pb-band"><Tracker /></section>; }
