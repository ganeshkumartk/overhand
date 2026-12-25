// The life of one enquiry, in the words each side reads. Shared by the website, the server and the admin.
export const STAGES = [
  { id: 'new', client: 'Received', tells: 'Your note is with us. A person reads it, usually the same working day.', studio: 'New' },
  { id: 'pricing', client: 'Being worked out', tells: 'We are checking stock, makers and dates for your number.', studio: 'Working on it' },
  { id: 'quoted', client: 'Quote ready', tells: 'Read it below. Approve it, or tell us what to change.', studio: 'Quote sent' },
  { id: 'approved', client: 'Approved', tells: 'Thank you. The sample comes next.', studio: 'Approved' },
  { id: 'sample', client: 'Sample', tells: 'One piece is made with your details for you to check.', studio: 'Sample' },
  { id: 'making', client: 'Being made', tells: 'The full order is being made and marked.', studio: 'Making' },
  { id: 'sent', client: 'On the way', tells: 'Packed and with the courier.', studio: 'Dispatched' },
  { id: 'delivered', client: 'Delivered', tells: 'It has arrived. Tell us how it landed.', studio: 'Delivered' },
] as const;
export const ALL_STAGES = [...STAGES.map(s => s.id), 'closed'] as const;
export type Stage = (typeof ALL_STAGES)[number];
export const stageAt = (s: string) => STAGES.findIndex(x => x.id === s);
export const studioName = (s: Stage) => (s === 'closed' ? 'Closed' : STAGES[stageAt(s)]?.studio ?? 'Working on it');

export const CLOTHS = [['Cocoa', '#3b2418'], ['Indigo', '#22315c'], ['Peacock', '#0f5c5e'], ['Marigold', '#e8a21c'], ['Madder', '#8d2f23'], ['Leaf', '#3f5a32'], ['Rose', '#b4566a'], ['Undyed', '#d8cdb8']] as const;
export const SHIP = [['office', 'One delivery to our office'], ['homes', 'To each person at home'], ['both', 'Some of each']] as const;

/** What the sender chose. Everything is optional except that it is a description of one order. */
export interface Wish { season: string; people: number; budget: number; by: string; ship: string; cloth: string; logo: boolean; names: boolean; card: string }
export interface Offer { each: number; people: number; extras: number; validTill: string; arriveBy: string; note: string; at: string }
export interface Msg { at: string; from: 'studio' | 'client'; text: string }
/** What the sender may see about their own enquiry. */
export interface Track { id: string; ref: string; at: string; name: string; company: string; note: string; summary: string; status: Stage; wish?: Wish; offer?: Offer; thread: Msg[]; moved: Partial<Record<Stage, string>> }
export const refOf = (key: string) => 'OH-' + key.slice(0, 5).toUpperCase();
export const offerTotal = (o: Offer) => o.each * o.people + o.extras;
