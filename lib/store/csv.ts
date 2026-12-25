// Reads and writes CSV the way Excel, Google Sheets and Numbers do. Safe to use in the browser.
export interface Table { head: string[]; rows: { row: number; cells: string[] }[]; mark: string }

/** Bytes of a text file to text. Knows UTF-8 with or without a mark, UTF-16 from Excel, and old Windows files. */
export function decode(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes).replace(/^\ufeff/, '');
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes).replace(/^\ufeff/, '');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\ufeff/, ''); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

/** the character between cells: comma, semicolon or tab, whichever the first line uses most outside quotes */
function separator(text: string): string {
  const n: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }; let q = false;
  for (const c of text) { if (c === '"') q = !q; else if (!q && (c === '\n' || c === '\r')) break; else if (!q && c in n) n[c]++; }
  return n['\t'] > n[','] && n['\t'] >= n[';'] ? '\t' : n[';'] > n[','] ? ';' : ',';
}

export function readCsv(input: string): { ok: true; table: Table } | { ok: false; error: string } {
  const text = input.replace(/^\ufeff/, ''), mark = separator(text), all: { row: number; cells: string[] }[] = [];
  let cells: string[] = [], cur = '', quoted = false, opened = 0, row = 1, was = false;
  const cell = () => { cells.push(cur); cur = ''; was = false; };
  const line = () => { cell(); if (cells.some(c => c.trim())) all.push({ row, cells }); cells = []; row++; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cur += c; else if (text[i + 1] === '"') { cur += '"'; i++; } else { quoted = false; was = true; } continue; }
    if (c === '"' && !was && !cur.trim()) { quoted = true; opened = row; cur = ''; }
    else if (c === mark) cell();
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; line(); }
    else if (!was || c.trim()) cur += c;
  }
  if (quoted) return { ok: false, error: `A quote mark opens on row ${opened} and never closes. Add the closing quote or remove the one that opens.` };
  if (cur || cells.length) line();
  if (!all.length) return { ok: false, error: 'The file is empty. Start from the template on this page.' };
  const [head, ...rows] = all;
  return { ok: true, table: { head: head.cells.map(h => h.trim()), rows: rows.map(r => ({ row: r.row, cells: r.cells.map(c => unguard(c.replace(/\r\n?/g, '\n'))) })), mark } };
}

/**
 * A cell that starts with = + - or @ is run as a formula by a spreadsheet, so text sent in a brief could run on somebody's computer.
 * A single quote in front stops that. It is taken off again when the file comes back.
 */
export const guard = (s: string) => (/^[\s']*[=+\-@]/.test(s) ? `'${s}` : s);
export const unguard = (s: string) => (/^'[\s']*[=+\-@]/.test(s) ? s.slice(1) : s);

export const writeCell = (v: string) => { const s = guard(v); return /[",;\t\n\r]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** Text of a CSV file. The mark at the start makes Excel read it as UTF-8. */
export const writeCsv = (rows: string[][]) => '\ufeff' + rows.map(r => r.map(writeCell).join(',')).join('\r\n') + '\r\n';
