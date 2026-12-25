/** Surfaces a visitor can lay over their own model. */
export const TONES: Record<string, { name: string; color: string; metal?: number; rough?: number; gloss?: boolean }> = {
  brass: { name: 'Brass', color: '#cfae74', metal: 1 }, copper: { name: 'Copper', color: '#cf8a68', metal: 1 }, steel: { name: 'Brushed steel', color: '#c3c2c0', metal: 1, rough: 1.3 },
  chalk: { name: 'Chalk glaze', color: '#d9d4ca' }, sky: { name: 'Duck egg glaze', color: '#9fbdc4' }, marigold: { name: 'Marigold lac', color: '#d3911a', gloss: true }, forest: { name: 'Forest lac', color: '#2f4a36', gloss: true },
  tan: { name: 'Tan leather', color: '#8a5230' }, cocoa: { name: 'Cocoa leather', color: '#3a251b' }, black: { name: 'Black', color: '#1f1c1b' },
};
type Row = [id: string, name: string, hex: string];
export const CLOTHS: Row[] = [['cocoa', 'Cocoa', '#3b281e'], ['ink', 'Ink', '#211915'], ['chalk', 'Chalk', '#e4dfd5'], ['forest', 'Forest', '#2f4236'], ['sky', 'Duck egg', '#a9c3c8'], ['marigold', 'Marigold', '#d49a2a']];
export const LININGS: Row[] = [['shell', 'Shell', '#cfdddd'], ['chalk', 'Chalk', '#e8e4da'], ['marigold', 'Marigold', '#d9a035'], ['forest', 'Forest', '#3a5143'], ['cocoa', 'Cocoa', '#4a3327']];
export const ROPES: Row[] = [['natural', 'Natural cotton', '#e6dac2'], ['marigold', 'Marigold', '#dc9f28'], ['cocoa', 'Cocoa', '#51382a'], ['ink', 'Ink', '#28201c']];
/** How a mark is made: what it does to the surface. */
export const TECHNIQUES = {
  engrave: { name: 'Engraved', color: '#120a05', opacity: 0.86, metal: 0.2, rough: 0.85, depth: -1 },
  deboss: { name: 'Pressed, no ink', color: '#000000', opacity: 0.62, metal: 0, rough: 0.7, depth: -1 },
  gold: { name: 'Gold foil', color: '#d9b36a', opacity: 1, metal: 1, rough: 0.28, depth: 0.4 },
  silver: { name: 'Silver foil', color: '#d5d5d8', opacity: 1, metal: 1, rough: 0.25, depth: 0.4 },
  print: { name: 'Printed in its own colours', color: '#ffffff', opacity: 1, metal: 0, rough: 0.7, depth: 0 },
} as const;
export type Technique = keyof typeof TECHNIQUES;
