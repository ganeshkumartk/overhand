import { inr, makeDays, priceAt, quote, type Terms, type Tiers } from '@/lib/price';
import { QUANTITIES } from '@/lib/site';
/** One product: its own price steps. A box: the usual quantities. */
export function PriceTable({ pieces, terms, days, unit }: { pieces: Tiers[]; terms?: Terms; days: number; unit: string }) {
  const at = terms ? QUANTITIES : pieces[0].map(t => t[0]);
  return <div className="overflow-x-auto"><table className="sheet tabular-nums"><thead><tr><th>{unit}</th><th className="r">Each</th><th className="r">Ready in</th></tr></thead><tbody>{at.map(q => <tr key={q}><td>{q.toLocaleString('en-IN')}{!terms && q === at[at.length - 1] ? ' and more' : ''}</td><td className="r">{inr(terms ? quote(terms, pieces, q).per : priceAt(pieces[0], q))}</td><td className="r">{makeDays(days, q)} days</td></tr>)}</tbody></table></div>;
}
