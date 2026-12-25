import Link from 'next/link';
import type { ReactNode } from 'react';
import { shop } from '@/lib/data';
import { inr, plan, priceAt, quote } from '@/lib/price';
import { boxView, fromDrawers } from '@/lib/view';

const TIERS: [number, string][] = [[2000, 'the-notebook-box'], [2500, 'first-monday'], [4500, 'quiet-thank-you'], [6500, 'five-years'], [9000, 'board-table']];
const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });

async function DiwaliDates() {
  const { settings } = await shop();
  return <div className="overflow-x-auto"><table className="sheet"><caption>Handmade boxes, to arrive by 22 October 2027</caption><thead><tr><th>Boxes</th><th>Ask for a sample by</th><th>Approve it by</th><th>Boxes leave us</th></tr></thead>
    <tbody>{[50, 250, 1000].map(q => { const p = plan(settings, 15, q, new Date(2027, 9, 22)); return <tr key={q}><td>{q.toLocaleString('en-IN')}</td><td>{day(p.start)}</td><td>{day(p.approve)}</td><td>{day(p.packed)}</td></tr>; })}</tbody></table>
    <p className="mt-3 text-soft">These are the latest dates and they do not count public holidays. Take two weeks off each one if you can, because every workshop is busy in September. Printed everyday goods need about a week less.</p></div>;
}
async function Kit({ about, items, slug, note }: { about: number; items: string[]; slug?: string; note?: string }) {
  const s = await shop(), g = items.map(s.product).filter(p => p !== undefined), b = slug ? s.box(slug) : undefined;
  return <><h2>Around {inr(about)}</h2><p>{g.map((p, i) => <span key={p.slug}>{i > 0 && ', '}<Link href={`/gifts/${p.slug}`}>{p.name}</Link></span>)}. That is {inr(quote(s.settings, g.map(p => p.prices), 25).per)} a box at 25, packed. {b ? <>You can see it as <Link href={`/boxes/${b.slug}`}>{b.name}</Link>.</> : note}</p></>;
}
/** Everyday things for a simple kit, with what they cost together at 100. */
async function Simple({ drawers }: { drawers: string[] }) {
  const l = fromDrawers(await shop(), drawers, 3); if (!l.length) return null;
  return <><h2>Under {inr(Math.ceil((l.reduce((n, p) => n + priceAt(p.prices, 100), 0) + 1) / 100) * 100)}</h2><p>{l.map((p, i) => <span key={p.slug}>{i > 0 && ', '}<Link href={`/gifts/${p.slug}`}>{p.name}</Link></span>)}. Together they cost {inr(l.reduce((n, p) => n + priceAt(p.prices, 100), 0))} a person at 100, with your logo. For many teams this is enough.</p></>;
}
async function Budgets() {
  const s = await shop(), rows = ([['Under 200', ['pens', 'keychains', 'notebooks']], ['200 to 1,000', ['mugs', 'bottles', 'bags', 'chargers']]] as [string, string[]][]).map(([n, d]) => [n, fromDrawers(s, d, 4)] as const).filter(r => r[1].length);
  return <div className="overflow-x-auto"><table className="sheet"><thead><tr><th>Each</th><th>What fits</th><th className="r">Price at 50</th></tr></thead><tbody>
    {rows.map(([n, l]) => <tr key={n}><td>{n}</td><td>{l.map((p, i) => <span key={p.slug}>{i > 0 && ', '}<Link href={`/gifts/${p.slug}`}>{p.name}</Link></span>)}</td><td className="r">{inr(Math.min(...l.map(p => priceAt(p.prices, 50))))} to {inr(Math.max(...l.map(p => priceAt(p.prices, 50))))}</td></tr>)}
    {TIERS.map(([m, x]) => { const b = s.box(x); return b && <tr key={x}><td>{inr(m)}</td><td><Link href={`/boxes/${x}`}>{b.name}</Link>: {b.items.map(i => s.product(i)!.name.toLowerCase()).join(', ')}</td><td className="r">{inr(quote(s.settings, boxView(s, b).pieces, 50).per)}</td></tr>; })}</tbody></table></div>;
}

export const GUIDE_TEXT: Record<string, ReactNode> = {
  'gift-tax-guide-india': <>
    <p className="text-lead">Three numbers cover most situations. They are ₹15,000 for employees under income tax, ₹50,000 for employees under GST and ₹20,000 for clients and partners.</p>
    <div className="overflow-x-auto"><table className="sheet"><caption>Checked on 23 December 2026</caption><thead><tr><th>Who receives it</th><th>Limit in a year</th><th>What happens above it</th></tr></thead><tbody>
    <tr><td>Employee, income tax</td><td>₹15,000 per tax year, gifts in kind</td><td>It can become taxable as a perquisite. One payroll guide says the whole value is taxed, not only the extra.</td></tr>
    <tr><td>Employee, GST</td><td>₹50,000 per financial year</td><td>The gifts can be treated as a taxable supply.</td></tr>
    <tr><td>Client, dealer or partner</td><td>₹20,000 per financial year</td><td>10% TDS on the full value, not only the extra.</td></tr></tbody></table></div>
    <h2>The employee limit went up</h2><p>For years the income tax limit was ₹5,000. Under the Income-tax Rules, 2026 it is ₹15,000 per tax year for gifts given from 1 April 2026. Many HR policies still carry the old number, so check yours. Cash and gift cards that work like cash do not get this benefit.</p>
    <p>It is a yearly total. A Diwali box at ₹4,000, a work anniversary gift at ₹4,500 and a welcome kit at ₹2,200 add up to ₹10,700, which is inside the limit.</p>
    <h2>You usually cannot claim the GST back</h2><p>Section 17(5)(h) of the CGST Act blocks input tax credit on goods given away as gifts. So treat GST on gifts as a cost and budget with it included. If a supplier tells you to claim it back, ask your accountant first.</p>
    <h2>Clients and partners are different</h2><p>If the total value of gifts and benefits to one business contact goes above ₹20,000 in a year, tax is deducted at 10%. This was section 194R and it now sits in section 393 of the Income-tax Act, 2025. Because the gift is not cash, the company usually has to handle the tax before giving it. Many companies simply stay under the number.</p>
    <h2>What we do on our side</h2><ul><li>Your list shows whether what you chose stays under the yearly limit for one person.</li><li>Invoices list each piece on its own line, so your finance team can see what is what.</li><li>Prices on this site are before GST. The rate depends on the pieces in the box and we confirm it on the quote.</li></ul>
    <h2>Sources</h2><ul><li><a href="https://assets.kpmg.com/content/dam/kpmgsites/xx/pdf/2026/03/fa26-081.pdf.coredownload.pdf">KPMG note on the Income-tax Rules, 2026</a></li><li><a href="https://cbic-gst.gov.in/pdf/press-release/pres-rls-gst-gift-dt10july.pdf">CBIC press release on gifts to employees</a></li><li><a href="https://www.incometaxindia.gov.in/w/tds-on-benefit-or-perquisite-arising-from-business-or-profession">Income Tax Department on TDS on benefits</a></li><li><a href="https://www.vantagecircle.com/en/blog/recognition-rewards-tax-rules-india/">Vantage Circle on reward tax rules</a></li></ul>
    <p className="text-soft">This is general information and not tax advice. Rules change. Please confirm with your chartered accountant before you act on it.</p>
  </>,
  'how-to-choose-corporate-gifts': <>
    <p className="text-lead">Choosing is hard because the question is too big. &quot;What should we give 200 people?&quot; has no answer. Three smaller questions do.</p>
    <h2>One thing to finish</h2><p>Coffee, chocolate, honey, a candle. It gets the box opened today. It also gets shared, and that is how the gift becomes a conversation. Spend about 15 to 20 percent of the budget here.</p>
    <h2>One thing to use</h2><p>A mug, a notebook, a pen. This goes into the hand most days. The rule is strict because the person already owns one. If yours is not better than theirs it will not be used. Spend about a third here.</p>
    <h2>One thing to keep</h2><p>A brass bowl, a stole, a set of tops. It does not need to be useful. It needs to be good enough that throwing it away feels wrong. Spend the rest here, which is usually half.</p>
    <h2>Then check four things</h2><ul><li><strong>Can everyone accept it?</strong> Think about food, leather, fragrance and religious objects. If you are not sure, leave it out.</li><li><strong>Can they carry it?</strong> Someone will take it home on a metro.</li><li><strong>Is their name on it?</strong> If not, is there a card with a real sentence?</li><li><strong>Would you keep it?</strong> If you would pass it to someone else, so will they.</li></ul>
    <h2>What to cut when the budget is small</h2><p>Cut the number of things and not the quality of each. At ₹2,000 we would send chocolate, a cotton notebook and three wooden tops. We would not send seven items that each cost ₹200. If you have ₹200 in all, send one good notebook or one good mug and stop there.</p>
  </>,
  'diwali-gift-planning-calendar': <>
    <p className="text-lead">Diwali falls on Friday, 29 October 2027 in most of India. Boxes should reach homes by the 22nd, because the week after that belongs to families and traffic.</p><DiwaliDates />
    <h2>June and July</h2><p>Fix two numbers, which are how many people and how much for each. Do not collect ideas yet. Without the two numbers every idea looks possible and nothing gets decided.</p>
    <h2>August</h2><p>Choose the box and ask for a sample. Hold it. Take it home for a weekend. Ask the one person in the office who never likes anything.</p>
    <h2>September</h2><p>Collect addresses. This takes longer than making the gifts. People move, pin codes are wrong and phone numbers are old. Our address link lets each person type their own and tells you who has not.</p>
    <h2>October</h2><p>There should be nothing to do in October. If there is, something went wrong in August.</p>
  </>,
  'employee-welcome-kit-ideas': <>
    <p className="text-lead">A welcome kit has one job. It tells a nervous person that somebody knew they were coming.</p>
    <h2>What to leave out</h2><ul><li>T-shirts, unless you already know the size.</li><li>Anything with the company values printed on it.</li><li>A second bottle, a second pen and a second bag. One of each is plenty.</li><li>Stickers for adults who did not ask for stickers.</li></ul>
    <Simple drawers={['mugs', 'notebooks', 'pens']} />
    <Kit about={2000} slug="the-notebook-box" items={['incense', 'cotton-notebook', 'spinning-tops']} />
    <Kit about={2500} slug="first-monday" items={['dark-chocolate', 'ceramic-mug', 'spinning-tops']} />
    <Kit about={4500} items={['coorg-coffee', 'leather-notebook', 'desk-planter']} note="The leather cover takes refills, so it lasts past the first project." />
    <h2>Write the card yourself</h2><p>Three lines are enough. Say who they will sit near, say one thing you are looking forward to and sign it with a first name. The manager should write it and HR should not.</p>
    <h2>If people join every week</h2><p>Order for a quarter. We keep the boxes in Bengaluru and send one each time you share a name. The person in Guwahati gets the same box as the person in Koramangala and nobody in HR is taping cartons.</p>
  </>,
  'where-to-put-your-logo': <>
    <p className="text-lead">Put the company inside and the person outside. If you remember one line from this page let it be that.</p>
    <h2>Why a big logo costs you money</h2><p>You are paying for an object that will be used in public for years. A large logo makes most people keep it at home or give it away. A small one lets them carry it. You wanted to be seen and the smaller mark does that better.</p>
    <h2>Where it works</h2><ul><li><strong>Mugs and bottles:</strong> one small print on the side away from the handle, in one colour.</li><li><strong>Brass and copper:</strong> under the base, or a mark no wider than a thumbnail near the foot.</li><li><strong>Leather:</strong> the inside cover, pressed without ink. Their initials go on the front.</li><li><strong>Clay:</strong> stamped into the foot before firing, where the potter puts their own mark.</li><li><strong>Cloth:</strong> a woven label in the seam.</li><li><strong>The box:</strong> inside the lid. It is the first thing they read and it never leaves the house.</li></ul>
    <h2>Check it before you decide</h2><p>Open the 3D studio, drop your logo on a piece and make it larger. There is a point where the object stops being a bowl and becomes a sign. Go one step smaller than that.</p>
  </>,
  'corporate-gift-budget-india': <>
    <p className="text-lead">Published figures put employee hampers in India at roughly ₹1,500 to ₹3,000 and gifts for business associates at ₹3,000 to ₹10,000. Here is what those numbers buy with us.</p><Budgets />
    <h2>What moves the price</h2><ul><li><strong>Quantity.</strong> Printed goods get much cheaper in bulk because the machine is set up once. Handmade boxes drop only a little. A bowl still takes the same number of hammer strokes.</li><li><strong>The piece to keep.</strong> It is usually half the box. If you need to save, change this one piece and leave the other two.</li><li><strong>Delivery.</strong> Sending to homes costs more than sending to one office. It is often worth it.</li></ul>
    <h2>Where money gets wasted</h2><p>On fillers. A box with nine things in it has one or two that someone wanted. Shredded paper and four small items nobody asked for make it look full in the photograph and nowhere else.</p><p>The published range is from <a href="https://www.credenceresearch.com/report/india-corporate-diwali-gifting-market">Credence Research</a>, which cites YourStory.</p>
  </>,
};
