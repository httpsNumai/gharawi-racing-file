/** Where the page stood, and how far into the song, when the soundtrack took the wheel. */
export type MusicScrollAnchor = { top: number; time: number };

/**
 * A place the page pauses so the visitor can read: a scroll position, and a
 * weight for how long to stay (1 for a short card; more for a block of text).
 */
export type MusicStop = { top: number; weight: number };

type MusicScrollFrame = {
  anchor: MusicScrollAnchor;
  /** Seconds into the song now. */
  time: number;
  /** Song length in seconds; NaN or Infinity until the file's metadata arrives. */
  duration: number;
  /** Lowest reachable scroll position. */
  bottom: number;
  /** Reading stops, anywhere on the page; those not ahead of the anchor are ignored. */
  stops?: readonly MusicStop[];
};

/** Share of the song spent standing still at the stops, the rest moving between them. */
const DWELL_SHARE = 0.65;
/** Longest pause at a single stop, in seconds. */
const MAX_DWELL = 6;
/** Seconds the page takes to get up to speed leaving a stop, and to settle into one. */
const RAMP = 1.2;
/** Longest stretch, in seconds, over which the page coasts to rest at the bottom. */
const EASE_OUT_SECONDS = 4;

/**
 * One leg of the journey, from rest to rest: speeds up over `rampIn`, runs
 * at a steady speed, and slows over `rampOut` (each a constant
 * acceleration, so the speed changes smoothly, never with a jolt).
 */
function leg(from: number, to: number, span: number, t: number, rampIn: number, rampOut: number) {
  const distance = to - from;
  if (span <= 0 || distance === 0) return to;
  const speed = distance / (span - rampIn / 2 - rampOut / 2);
  if (t <= rampIn) return from + (speed * t * t) / (2 * rampIn);
  if (t >= span - rampOut) {
    const left = span - t;
    return to - (speed * left * left) / (2 * rampOut);
  }
  return from + speed * (t - rampIn / 2);
}

/**
 * Scroll position that keeps the page in step with the song, from the
 * anchor (where the visitor pressed play) to the bottom of the page at the
 * song's last second. On the way it stops at each reading stop ahead, and
 * stays there for a share of the song in proportion to the stop's weight;
 * between stops it glides, its time in proportion to the distance, so every
 * leg moves at the same average speed. The last leg coasts to rest at the
 * bottom. Returns null while the song's length is unknown.
 */
export function musicScrollTarget({
  anchor,
  time,
  duration,
  bottom,
  stops = [],
}: MusicScrollFrame): number | null {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const total = duration - anchor.time;
  if (total <= 0) return bottom;
  const t = Math.min(total, Math.max(0, time - anchor.time));

  // The stops still ahead, in order, without near-duplicates.
  const ahead: MusicStop[] = [];
  for (const stop of [...stops].sort((a, b) => a.top - b.top)) {
    if (stop.top <= anchor.top + 1 || stop.top >= bottom - 1) continue;
    const last = ahead[ahead.length - 1];
    if (last && stop.top - last.top < 8) last.weight = Math.max(last.weight, stop.weight);
    else ahead.push({ ...stop });
  }

  const weights = ahead.reduce((sum, stop) => sum + stop.weight, 0);
  const dwells = ahead.map((stop) =>
    Math.min(MAX_DWELL, (DWELL_SHARE * total * stop.weight) / Math.max(weights, 1)),
  );
  const moving = total - dwells.reduce((sum, d) => sum + d, 0);
  const points = [anchor.top, ...ahead.map((stop) => stop.top), bottom];
  const distance = bottom - anchor.top;

  let left = t;
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]!;
    const to = points[i + 1]!;
    const span = distance > 0 ? (moving * (to - from)) / distance : moving / (points.length - 1);
    const final = i === points.length - 2;
    if (left < span || final) {
      const rampIn = Math.min(RAMP, span * 0.3);
      const rampOut = Math.min(final ? EASE_OUT_SECONDS : RAMP, span * 0.4);
      return leg(from, to, span, Math.min(left, span), rampIn, rampOut);
    }
    left -= span;
    const dwell = dwells[i] ?? 0;
    if (left < dwell) return to;
    left -= dwell;
  }
  return bottom;
}
