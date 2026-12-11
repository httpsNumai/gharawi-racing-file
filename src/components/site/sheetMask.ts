export type Rect = readonly [number, number, number, number];

/**
 * Clears everything in a reference sheet except the cars inside `rects`: the
 * pale studio backdrop is flood-filled in from each rectangle's edges, so
 * light paint inside a car's outline survives. Works on raw RGBA pixels so it
 * can run in a worker, off the thread that scrolls the page.
 */
export function maskSheet(
  px: Uint8ClampedArray,
  width: number,
  height: number,
  rects: readonly Rect[],
) {
  const keep = new Uint8Array(width * height);
  for (const [x0, y0, x1, y1] of rects) {
    const w = x1 - x0;
    const h = y1 - y0;
    const bg = new Uint8Array(w * h);
    const isBg = (x: number, y: number) => {
      const o = ((y0 + y) * width + x0 + x) * 4;
      const r = px[o]!;
      const g = px[o + 1]!;
      const b = px[o + 2]!;
      const mn = Math.min(r, g, b);
      return mn > 150 && Math.max(r, g, b) - mn < 14;
    };
    const queue = new Int32Array(w * h);
    let qh = 0;
    let qt = 0;
    const seed = (x: number, y: number) => {
      const i = y * w + x;
      if (!bg[i] && isBg(x, y)) {
        bg[i] = 1;
        queue[qt++] = i;
      }
    };
    for (let x = 0; x < w; x++) {
      seed(x, 0);
      seed(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      seed(0, y);
      seed(w - 1, y);
    }
    while (qh < qt) {
      const i = queue[qh++]!;
      const x = i % w;
      const y = (i - x) / w;
      if (x > 0) seed(x - 1, y);
      if (x < w - 1) seed(x + 1, y);
      if (y > 0) seed(x, y - 1);
      if (y < h - 1) seed(x, y + 1);
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!bg[y * w + x]) keep[(y0 + y) * width + x0 + x] = 1;
      }
    }
  }
  for (let i = 0; i < keep.length; i++) {
    if (!keep[i]) {
      px[i * 4] = 8;
      px[i * 4 + 1] = 8;
      px[i * 4 + 2] = 10;
      px[i * 4 + 3] = 0;
    }
  }
}
