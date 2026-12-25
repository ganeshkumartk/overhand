/** Address of a file in public/. The static preview runs from an unknown folder and sets window.__root. */
export const asset = (path: string) => (typeof window === 'undefined' ? '' : (window as { __root?: string }).__root ?? '') + path;
