import { Landing, Three } from '@/components/landing';
import { Closing, Head, Rows, Split } from '@/components/ui';
import { makeDays, totalDays } from '@/lib/price';
import { shop } from '@/lib/data';
import { meta } from '@/lib/seo';
export const metadata = meta('/bulk-orders', 'Bulk corporate gifts in India, 100 to 10,000', 'Corporate gifts in bulk with your logo, from 100 to 10,000 pieces. Prices shown for your number, one approved sample, delivery across India.');
const N = [100, 500, 1000];
export default async function Page() {
  const { settings: s } = await shop();
  const steps: [string, (q: number) => number][] = [['Sample made and approved', () => s.sampleDays], ['Handmade boxes, made and checked', q => makeDays(15, q)], ['In transit', () => s.transitDays]];
  return (
    <>
      <Landing crumb="Bulk orders" img="story-stack" title="Two thousand gifts without two thousand problems" lead="Large orders go wrong in three places. Pieces do not match the sample, addresses are wrong and nobody knows where parcel 1,412 is. We plan around those three." text="You get one person who stays with the order from the first call to the last delivery." actions={[['/your-list', 'Build an estimate'], ['/contact', 'Talk to us']]} />
      <section className="wrap py-band"><Head lead="This is the slowest case, three handmade pieces in a box. Printed everyday goods take less. Each product page shows its own days.">How a large order moves</Head><div className="overflow-x-auto"><table className="sheet tabular-nums"><thead><tr><th>Working days for</th>{N.map(q => <th key={q} className="r">{q.toLocaleString('en-IN')} boxes</th>)}</tr></thead><tbody>{steps.map(([n, f]) => <tr key={n}><td>{n}</td>{N.map(q => <td key={q} className="r">{f(q)}</td>)}</tr>)}<tr className="font-medium"><td>Total</td>{N.map(q => <td key={q} className="r">{totalDays(s, 15, q)}</td>)}</tr></tbody></table></div><p className="mt-3.5 max-w-[66ch] text-soft">Above 2,000 boxes, and for bidri or silk in any large number, we plan with the workshops first and give you dates in writing.</p></section>
      <Three items={[['Matched to the sample', 'The approved sample stays on our table. Each batch is compared with it before packing. What does not match goes back.'], ['Addresses without spreadsheets', 'Each person fills in their own address through a link. You see who has not. Nobody in HR collects pin codes.'], ['Tracked box by box', 'One sheet for the whole order with the name, the status and the date. Failed deliveries are tried again and then you decide.']]} />
      <section className="wrap py-band"><Split top><h2>For your purchase team</h2><Rows rows={[['Payment', 'Half in advance, half before dispatch'], ['Invoice', 'GST invoice with each piece on its own line'], ['Samples', 'One, adjusted against a confirmed order'], ['Spares', 'We make 2 percent extra to cover breakage'], ['Different boxes in one order', 'Yes, by level or by city']]} /></Split></section>
      <Closing title="Have a number and a date?" text="Put them in the list. It works backwards from the day the boxes should arrive and tells you when to start." />
    </>
  );
}
