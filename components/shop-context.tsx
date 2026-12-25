'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { Drawer } from '@/lib/data';
import type { Settings } from '@/lib/store/types';
interface Value { settings: Settings; drawers: Drawer[] }
const Context = createContext<Value | null>(null);
export const ShopProvider = ({ value, children }: { value: Value; children: ReactNode }) => <Context.Provider value={value}>{children}</Context.Provider>;
export function useShop() { const v = useContext(Context); if (!v) throw new Error('ShopProvider is missing'); return v; }
