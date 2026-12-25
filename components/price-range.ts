import type { Tiers } from '@/lib/price';
/** lowest price at any quantity and highest price at the smallest quantity */
export const priceRange = (l: { prices: Tiers }[]) => [Math.min(...l.flatMap(p => p.prices.map(x => x[1]))), Math.max(...l.map(p => p.prices[0][1]))] as const;
