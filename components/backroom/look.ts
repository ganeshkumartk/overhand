// Shared by server and browser components.
const look = { solid: 'border-ink bg-ink text-white hover:bg-cocoa', line: 'border-edge bg-paper hover:border-ink', quiet: 'border-transparent hover:bg-mist', danger: 'border-clay bg-paper text-clay hover:bg-clay hover:text-white' };
export type Look = keyof typeof look;
export const button = (kind: Look = 'line', small = false) => `inline-flex items-center justify-center gap-2 rounded-md border text-center font-medium leading-tight whitespace-nowrap no-underline duration-100 disabled:opacity-45 disabled:pointer-events-none ${small ? 'min-h-8 px-2.5 text-[.875rem] max-md:min-h-10' : 'min-h-10 px-4 text-[.9375rem] max-md:min-h-11'} ${look[kind]}`;
/** "2 products", "1 product" */
export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
