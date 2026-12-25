import { SeasonRow } from '@/components/season-row';
import { Closing, Crumbs, Head } from '@/components/ui';
import { niceDay, orderBy, upcoming } from '@/lib/seasons';
import { meta } from '@/lib/seo';

export const metadata = meta('/seasons', 'Festive corporate gifting calendar for India', 'Curated corporate gifts for Pongal, Eid, Holi, Ugadi, Onam, Ganesh Chaturthi, Dussehra, Diwali, Christmas and New Year, with the date to confirm by.');
export const revalidate = 3600;
export default function Page() {
  return (
    <>
      <Crumbs trail={[['Festive seasons']]} />
      <section className="wrap pt-2.5 pb-10"><Head as="h1" lead="Thirteen moments when companies give, each with three sets picked for it and the day to confirm by.">The gifting year</Head><SeasonRow /></section>
      <section className="wrap pb-band"><h2 className="mb-6">Plan the whole year at once</h2><div className="overflow-x-auto"><table className="sheet"><thead><tr><th scope="col">Season</th><th scope="col">Day</th><th scope="col">Confirm by</th></tr></thead>
        <tbody>{upcoming().map(s => <tr key={s.slug}><th scope="row"><a className="link" href={`/seasons/${s.slug}`}>{s.name}</a></th><td>{niceDay(s.date)}{s.approx && ' (to be confirmed)'}</td><td>{niceDay(orderBy(s.date))}</td></tr>)}</tbody></table></div>
        <p className="mt-4 text-soft">Moon sighting and regional calendars can move a festival by a day. Large orders need more time than the dates above.</p></section>
      <Closing />
    </>
  );
}
