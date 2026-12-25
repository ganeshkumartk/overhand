// The shape of everything the admin can change. The website, the importer and the seed files all use these types.
import type { Msg, Offer, Stage, Wish } from '../journey.ts';

export type Shelf = 'finish' | 'use' | 'keep';
export type Who = 'joiners' | 'team' | 'clients' | 'board' | 'diwali' | 'leaving' | 'event';
export type Mark = 'screen print' | 'uv print' | 'laser engraving' | 'embroidery' | 'deboss' | 'foil' | 'sublimation' | 'woven label' | 'paper band' | 'pressed in clay';

export interface Category {
  slug: string; name: string;
  /** one short sentence under the name */
  line: string;
  /** position in the cabinet, from 1 */
  order: number;
  /** picture key or upload address, used where the drawer picture is missing */
  image: string;
  /** address of the open drawer picture, empty for the plain drawer */
  drawer: string;
  active: boolean;
}
export interface Product {
  slug: string; name: string; category: string;
  /** everyday: branded goods at market prices. original: made only by us. */
  range: 'everyday' | 'original';
  /** one or two plain sentences */
  blurb: string; body: string;
  /** price for one piece in rupees before GST at each quantity, smallest quantity first. The first quantity is the smallest order. */
  prices: [number, number][];
  /** working days to make the smallest order, after the sample is approved */
  days: number;
  /** picture keys from photos/ or addresses of uploads. The first one is the main picture. */
  images: string[];
  /** address of a GLB model for the 3D studio, or empty */
  model: string;
  /** colour name and hex value */
  colours: [string, string][];
  marks: Mark[];
  /** facts such as size, material, capacity */
  spec: Record<string, string>;
  tags: string[];
  active: boolean;
  /** only for originals */
  shelf?: Shelf; craft?: string; life?: string; lifeDays?: number; fit?: Partial<Record<Who, number>>;
}
export interface GiftBox { slug: string; name: string; items: [string, string, string]; line: string; why: string; occasion: string; cloth: string; lining: string; active: boolean }
export interface Settings {
  name: string; email: string; phone: string; whatsapp: string; city: string; hours: string;
  /** price of the packed box itself, delivery and setup, in rupees */
  boxPrice: number; shipHome: number; shipOffice: number; setup: number; setupFree: number;
  sampleDays: number; transitDays: number;
}
export interface Catalogue { categories: Category[]; products: Product[]; boxes: GiftBox[]; settings: Settings }
/** An enquiry sent from the website. The admin moves it along and the sender can watch with their private link. */
export interface Brief { id: string; at: string; name: string; company: string; email: string; phone: string; note: string; summary: string; status: Stage; /** what happened to the copy sent by email or webhook */ copy?: 'sent' | 'failed'; /** secret part of the sender's private link */ key?: string; wish?: Wish; offer?: Offer; thread?: Msg[]; moved?: Partial<Record<Stage, string>> }
