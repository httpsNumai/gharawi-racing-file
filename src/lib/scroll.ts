import Lenis from "lenis";

/**
 * One rAF loop for the whole page. Lenis advances first, then every
 * scroll-driven component reads its own rect and writes styles directly —
 * nothing here goes through React state, so scrolling never re-renders.
 */

type Tick = (time: number) => void;

const subscribers = new Set<Tick>();
let lenis: Lenis | null = null;

/** Set once the first load has been put back at the top. */
let startedAtTop = false;

export function startScroll(): () => void {
  // A refresh starts from the top rather than where the visitor left off:
  // the page opens with a scroll-driven sequence that should play in order.
  if (!startedAtTop) {
    startedAtTop = true;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
  // syncTouch: on phones Lenis drives touch scrolling too, so the scroll
  // position moves on every frame as it does with a wheel. iPhone Safari
  // otherwise reports native scrolling to the page in delayed bursts, and
  // the scroll-driven car stalls, then jumps. It runs even with reduced
  // motion, because the car (src/components/site/HeroCar.tsx) always
  // animates and needs that per-frame scroll to move smoothly.
  lenis = new Lenis({
    respectReducedMotion: false,
    lerp: 0.09,
    smoothWheel: true,
    wheelMultiplier: 0.9,
    syncTouch: true,
    // Lenis measures the release speed over a single frame, which makes the
    // glide depend on the refresh rate; touchMomentum supplies it instead.
    touchInertiaExponent: 0,
  });
  const stopMomentum = touchMomentum(lenis);

  let raf = 0;
  const loop = (time: number) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    stopMomentum();
    lenis?.destroy();
    lenis = null;
  };
}

/** Release speed is measured over the last moves within this window. */
const SAMPLE_MS = 100;
/** A finger held still this long before lifting releases without a glide. */
const HELD_MS = 60;
/**
 * Glide decay, as a Lenis lerp: about 2 per second of remaining distance,
 * close to the deceleration of native iOS scrolling. Lenis damps by time,
 * so the glide is the same at 60 and 120 Hz.
 */
const GLIDE_LERP = 0.035;
const GLIDE_RATE = GLIDE_LERP * 60;

/**
 * Continues a touch scroll after the finger lifts, from the finger's speed
 * over its last moves (in pixels per millisecond), so the glide starts at
 * that speed and eases out like native momentum. A new touch stops it:
 * Lenis resets on touchstart.
 */
function touchMomentum(instance: Lenis): () => void {
  const samples: { t: number; y: number }[] = [];
  const record = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (!touch) return;
    samples.push({ t: event.timeStamp, y: touch.clientY });
    while (samples.length > 2 && samples[0]!.t < event.timeStamp - SAMPLE_MS) samples.shift();
  };
  const start = (event: TouchEvent) => {
    samples.length = 0;
    record(event);
  };
  const end = (event: TouchEvent) => {
    if (event.touches.length > 0) return;
    const first = samples[0];
    const last = samples[samples.length - 1];
    samples.length = 0;
    if (!first || !last || event.timeStamp - last.t > HELD_MS || last.t <= first.t) return;
    const speed = (first.y - last.y) / (last.t - first.t);
    const glide = Math.max(-6000, Math.min(6000, (speed * 1000) / GLIDE_RATE));
    if (Math.abs(glide) < 4) return;
    instance.scrollTo(instance.targetScroll + glide, { lerp: GLIDE_LERP });
  };
  const options = { passive: true };
  window.addEventListener("touchstart", start, options);
  window.addEventListener("touchmove", record, options);
  window.addEventListener("touchend", end, options);
  return () => {
    window.removeEventListener("touchstart", start);
    window.removeEventListener("touchmove", record);
    window.removeEventListener("touchend", end);
  };
}

export function onFrame(fn: Tick): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

/** Advances music-driven scrolling through the existing Lenis instance. */
export function scrollToPosition(top: number) {
  if (lenis) lenis.scrollTo(top, { immediate: true });
  else window.scrollTo({ top, behavior: "instant" });
}

/** Glides to a scroll position through Lenis (or the browser's smooth scroll). */
export function glideToPosition(top: number) {
  if (lenis) lenis.scrollTo(top, { duration: 1.1 });
  else window.scrollTo({ top, behavior: "smooth" });
}

/** Smooth-scrolls to an in-page hash like `#season`, or to the top for `#top`. */
export function scrollToHash(hash: string) {
  const target = hash === "#top" ? 0 : document.querySelector<HTMLElement>(hash);
  if (target === null) return;
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.6 });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target });
  } else {
    target.scrollIntoView();
  }
}
