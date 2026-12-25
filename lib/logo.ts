'use client';
import { useSyncExternalStore } from 'react';
/** The visitor's logo, kept in this browser tab only, so it is already there on the next product. */
const KEY = 'overhand.logo', bus = new Set<() => void>(); let now: string | null | undefined;
const read = () => { if (now === undefined) { try { now = sessionStorage.getItem(KEY); } catch { now = null; } } return now; };
export const useLogo = () => useSyncExternalStore(f => { bus.add(f); return () => { bus.delete(f); }; }, read, () => null);
export function setLogo(v: string | null) { now = v; try { if (v) sessionStorage.setItem(KEY, v); else sessionStorage.removeItem(KEY); } catch { /* it still works on this page */ } bus.forEach(f => f()); }
/** Reads a picture file, removes a plain background, trims the edges and returns a small PNG. */
export async function readLogo(file: File) { const { logoFrom } = await import('./studio/logo'), { canvas } = await logoFrom(file), k = Math.min(1, 640 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }
