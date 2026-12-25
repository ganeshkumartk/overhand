// Fixed settings. Anything a person changes day to day is in the admin (lib/store).
export const SITE = {
  name: 'Overhand',
  domain: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://www.overhand.example'),
  updated: '2026-12-23',
};
export const RULES = {
  max: 50000,
  /** how the price of the packed box falls with quantity. 25 is the list price. */
  steps: [[10, 1.12], [25, 1], [100, 0.94], [250, 0.9], [500, 0.86], [1000, 0.82]] as [number, number][],
  /** extra working days as an order grows */
  extra: [[1, 0], [100, 6], [500, 15], [1000, 25]] as [number, number][],
  /** gifts in kind to one employee in a tax year, Income-tax Rules 2026 */
  employeeLimit: 15000,
  /** benefits to one business contact in a year before TDS */
  clientLimit: 20000,
};
/** budgets offered for one person, everyday goods first */
export const BUDGETS = [50, 100, 200, 350, 500, 1000, 2500, 4500, 9000, 14000];
/** budgets for a packed box of three originals */
export const BOX_BUDGETS = [2000, 2500, 3000, 4500, 6500, 9000, 14000];
export const QUANTITIES = [10, 25, 50, 100, 250, 500, 1000];
