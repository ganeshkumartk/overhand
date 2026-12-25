// The categories, gathered by the part of a day they belong to. A category the admin adds that is not named here appears under "More".
export const WORLDS = [
  { slug: 'desk', name: 'The desk', line: 'What is in reach from nine to six.', cats: ['notebooks', 'pens', 'desk', 'stationery', 'calendars', 'mice', 'keyboards', 'gadgets', 'lanyards'] },
  { slug: 'table', name: 'The pantry', line: 'Eaten, brewed and passed around.', cats: ['coffee-tea', 'chocolates', 'snacks', 'sweets', 'hampers', 'mugs', 'bottles', 'lunch'] },
  { slug: 'carry', name: 'On the move', line: 'For the commute and the trip.', cats: ['bags', 'travel', 'wallets', 'umbrellas', 'keychains', 'cables', 'chargers', 'audio', 'smart'] },
  { slug: 'wear', name: 'To wear', line: 'Worn outside work if we get it right.', cats: ['tshirts', 'caps', 'socks', 'fitness', 'wellness'] },
  { slug: 'home', name: 'At home', line: 'Where the family sees it.', cats: ['decor', 'candles', 'textiles', 'kitchen', 'glassware', 'frames', 'plants'] },
  { slug: 'joy', name: 'Play and honour', line: 'Games, children, the planet and milestones.', cats: ['games', 'kids', 'eco', 'awards'] },
];
export function grouped<T extends { slug: string }>(list: T[]) {
  const by = new Map(list.map(c => [c.slug, c])), used = new Set(WORLDS.flatMap(w => w.cats));
  const out = WORLDS.map(w => ({ ...w, items: w.cats.flatMap(s => by.get(s) ?? []) }));
  const rest = list.filter(c => !used.has(c.slug));
  return [...out, ...(rest.length ? [{ slug: 'more', name: 'More', line: 'Newly added.', cats: [], items: rest }] : [])].filter(w => w.items.length);
}
