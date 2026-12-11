import type { MusicStop } from "./music-scroll";

/** A section taller than the screen by less than this (in screens) still gets one stop. */
const ONE_STOP_SLACK = 0.25;
/** Furthest apart, in screens, the stops down a tall section may be. */
const STOP_STEP = 0.8;
/** Characters of text a weight of 1 stands for. */
const CHARS_PER_WEIGHT = 150;
const MAX_WEIGHT = 2.5;

/**
 * Where the music-driven scroll pauses for reading, read from the page as it
 * is laid out now (see musicScrollTarget).
 *
 * A pinned section declares its own stops in `data-music-stops`: a
 * comma-separated list of points along its pinned stretch (0 where it pins,
 * 1 where it lets go), each with a weight of 1; an empty list means none.
 * Any other section gets a stop that centres it on screen, or, if it is
 * taller than the screen, stops a screenful or less apart from its top to
 * its bottom; it is weighted by how much text each stop shows.
 */
export function readMusicStops(): MusicStop[] {
  const vh = window.innerHeight;
  const stops: MusicStop[] = [];
  for (const section of document.querySelectorAll<HTMLElement>("main > section")) {
    const top = section.getBoundingClientRect().top + window.scrollY;
    const extra = section.offsetHeight - vh;
    const declared = section.dataset["musicStops"];
    if (declared !== undefined) {
      for (const point of declared.split(",")) {
        const f = Number(point);
        if (point.trim() !== "" && Number.isFinite(f)) stops.push({ top: top + f * extra, weight: 1 });
      }
      continue;
    }
    const positions: number[] = [];
    if (extra < ONE_STOP_SLACK * vh) positions.push(top + extra / 2);
    else {
      const count = Math.ceil(extra / (STOP_STEP * vh)) + 1;
      for (let i = 0; i < count; i++) positions.push(top + (extra * i) / (count - 1));
    }
    const chars = (section.textContent ?? "").replace(/\s+/g, " ").length;
    const weight = Math.min(MAX_WEIGHT, Math.max(1, chars / positions.length / CHARS_PER_WEIGHT));
    for (const position of positions) stops.push({ top: Math.max(0, position), weight });
  }
  return stops;
}
