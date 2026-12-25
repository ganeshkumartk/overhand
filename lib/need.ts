'use client';
import { useSyncExternalStore } from 'react';
import { clampQty } from './price';

/** Who we are buying for: a number of people and a budget for each. Set once in the header, used by every price on the site. */
export interface Need { people: number; budget: number }
const KEY = 'overhand-need', START: Need = { people: 50, budget: 0 };
let now = START, loaded = false;
const heard = new Set<() => void>();
const load = () => { if (!loaded && typeof window !== 'undefined') { loaded = true; try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (v && v.people > 0) now = { people: clampQty(v.people), budget: +v.budget || 0 }; } catch { /* first visit or private mode */ } } return now; };
export const useNeed = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, load, () => START);
export function setNeed(p: Partial<Need>) { now = { ...load(), ...p }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* kept for this tab */ } heard.forEach(f => f()); }
