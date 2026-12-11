/** Where the page stood, and how far into the song, when the soundtrack took the wheel. */
export type MusicScrollAnchor = { top: number; time: number };

type MusicScrollFrame = {
  anchor: MusicScrollAnchor;
  /** Seconds into the song now. */
  time: number;
  /** Song length in seconds; NaN or Infinity until the file's metadata arrives. */
  duration: number;
  /** Lowest reachable scroll position. */
  bottom: number;
};

/** Longest stretch, in seconds, over which the page coasts to a stop. */
const EASE_OUT_SECONDS = 4;

/**
 * Scroll position that keeps the page in step with the song: the anchor
 * position at the anchor time and the bottom of the page at the song's last
 * second. The page travels at a steady speed, then, over the last few
 * seconds, slows smoothly to rest (a quadratic ease-out that picks up the
 * steady speed exactly, so there is no jolt where it begins). Returns null
 * while the length is unknown.
 */
export function musicScrollTarget({
  anchor,
  time,
  duration,
  bottom,
}: MusicScrollFrame): number | null {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const total = duration - anchor.time;
  if (total <= 0) return bottom;
  const distance = bottom - anchor.top;
  const t = Math.min(total, Math.max(0, time - anchor.time));
  const ease = Math.min(EASE_OUT_SECONDS, total * 0.25);
  const cruise = total - ease;
  // Steady speed chosen so the cruise plus the ease-out (which covers half
  // the ground the steady speed would) ends exactly at the bottom.
  const speed = distance / (cruise + ease / 2);
  if (t <= cruise) return anchor.top + speed * t;
  const u = t - cruise;
  return anchor.top + speed * cruise + speed * (u - (u * u) / (2 * ease));
}
