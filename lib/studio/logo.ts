/** Turns an uploaded logo into a clean mark. A white or flat background is removed, clear backgrounds are kept. */
export async function logoFrom(file: File) {
  const url = URL.createObjectURL(file); try {
    const im = new Image(); im.src = url; await im.decode(); const W = im.naturalWidth || 800, H = im.naturalHeight || 400, k = 1024 / Math.max(W, H), c = document.createElement('canvas'), w = (c.width = Math.max(1, Math.round(W * k))), h = (c.height = Math.max(1, Math.round(H * k))), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data; let clear = 0; for (let i = 3; i < p.length; i += 4) if (p[i] < 200) clear++;
    if (clear < (w * h) * 0.02) { const at = (x: number, y: number) => (y * w + x) * 4, corner = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)], bg = [0, 1, 2].map(j => corner.reduce((s, i) => s + p[i + j], 0) / 4); for (let i = 0; i < p.length; i += 4) { const far = Math.max(Math.abs(p[i] - bg[0]), Math.abs(p[i + 1] - bg[1]), Math.abs(p[i + 2] - bg[2])); p[i + 3] = Math.min(255, Math.max(0, (far - 18) * 5)); } g.putImageData(d, 0, 0); }
    const q = g.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (q[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0 || y1 <= y0) throw new Error('blank');
    const o = document.createElement('canvas'), m = 10; o.width = x1 - x0 + 1 + m * 2; o.height = y1 - y0 + 1 + m * 2; o.getContext('2d')!.drawImage(c, x0 - m, y0 - m, o.width, o.height, 0, 0, o.width, o.height); return { canvas: o, ratio: o.width / o.height };
  } finally { URL.revokeObjectURL(url); }
}
