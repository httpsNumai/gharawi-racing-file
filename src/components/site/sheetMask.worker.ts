import { maskSheet, type Rect } from "./sheetMask";

type Job = { px: Uint8ClampedArray; width: number; height: number; rects: Rect[] };

self.onmessage = (event: MessageEvent<Job>) => {
  const { px, width, height, rects } = event.data;
  maskSheet(px, width, height, rects);
  (self as unknown as Worker).postMessage(px, [px.buffer]);
};
