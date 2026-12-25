'use client';
import { useSyncExternalStore } from 'react';
import { clampQty } from './price';

/** One line of the visitor's list: a packed box of three (boxed) or loose pieces (one slug). */
export interface Line { id: string; name: string; items: string[]; qty: number; boxed: boolean; href: string; note?: string }
const KEY = 'overhand-list', none: Line[] = [];
let lines: Line[] = none, loaded = false;
const heard = new Set<() => void>();
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? (v as Line[]) : none; } catch { return none; } };
const load = () => { if (!loaded && typeof window !== 'undefined') { loaded = true; lines = read(); } return lines; };
function save(next: Line[]) { lines = next; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: the list lives until the tab closes */ } heard.forEach(f => f()); }
const listen = (f: () => void) => {
  const other = (e: StorageEvent) => { if (e.key === KEY) { lines = read(); f(); } };
  heard.add(f); window.addEventListener('storage', other); return () => { heard.delete(f); window.removeEventListener('storage', other); };
};
export const useList = () => useSyncExternalStore(listen, load, () => none);
export function addLine(l: Omit<Line, 'id'>) {
  const same = load().find(x => x.items.join() === l.items.join() && x.boxed === l.boxed && x.note === l.note);
  save(same ? lines.map(x => (x === same ? { ...x, qty: l.qty } : x)) : [...lines, { ...l, id: Math.random().toString(36).slice(2, 9) }]);
}
export const setQty = (id: string, qty: number) => save(load().map(l => (l.id === id ? { ...l, qty: clampQty(qty) } : l)));
export const dropLine = (id: string) => save(load().filter(l => l.id !== id));
