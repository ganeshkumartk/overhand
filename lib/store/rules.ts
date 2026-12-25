// Lists and limits shared by the validators, the importer and the screens. Safe to use in the browser.
import type { Mark, Shelf, Who } from './types.ts';

export const MARKS: Mark[] = ['screen print', 'uv print', 'laser engraving', 'embroidery', 'deboss', 'foil', 'sublimation', 'woven label', 'paper band', 'pressed in clay'];
export const SHELVES: Shelf[] = ['finish', 'use', 'keep'];
export const SHELF_NAMES: Record<Shelf, string> = { finish: 'To finish', use: 'To use', keep: 'To keep' };
export const WHO: Who[] = ['joiners', 'team', 'clients', 'board', 'diwali', 'leaving', 'event'];
export const WHO_NAMES: Record<Who, string> = { joiners: 'New joiners', team: 'Whole team', clients: 'Clients', board: 'Board and founders', diwali: 'Diwali', leaving: 'Someone leaving', event: 'Event guests' };
export const RANGES = ['everyday', 'original'] as const;
/** cloth on the outside of a box and the lining inside, with a colour for the small squares in the admin */
export const CLOTHS: Record<string, string> = { cocoa: '#2f1f17', ink: '#1f1612', forest: '#3f5a45', marigold: '#f2b134', chalk: '#e9e6df', sky: '#9fbfc7', shell: '#c3d6da' };

export const LIMITS = {
  slug: 64, name: 80, line: 160, blurb: 240, body: 4000,
  steps: 14, quantity: 100000, price: 1000000, days: 365,
  images: 12, colours: 24, specs: 24, tags: 24, fit: 10,
  pictureBytes: 8 * 1024 * 1024, modelBytes: 25 * 1024 * 1024, importBytes: 4 * 1024 * 1024, importRows: 5000,
};
export const PICTURE_WIDTHS = [240, 480, 960, 1600];

export const slugify = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, LIMITS.slug).replace(/-+$/, '');
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
