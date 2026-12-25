/** Only for the static copy: which of its shared pages holds a gift. scripts/preview.mjs works it out the same way. */
export const SETS = 20;
export const setOf = (slug: string) => `set-${[...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % SETS}`;
