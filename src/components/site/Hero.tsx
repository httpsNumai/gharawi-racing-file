import { useEffect, useRef } from "react";
import circuitUrl from "@/assets/hero-circuit.jpg";
import filmUrl from "@/assets/opening-film.mp4";
import { useContent } from "@/i18n";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { easeOutCubic, lerp, pinProgress, range } from "@/lib/math";
import { onFrame } from "@/lib/scroll";
import { HeroCar } from "./HeroCar";

/**
 * The grid at dusk. Stacked layers, pinned; one scroll range moves each at
 * its own rate:
 *
 * The far layer is the driver's last-race film, looping silently over a
 * still of the circuit; it pauses for reduced motion and once the stage has
 * scrolled away.
 *
 *   0.00 – 0.18  tyre smoke drifts off the lens; the plume billowing behind
 *                the opening line thins out puff by puff as it goes
 *   0.08 – 0.24  GHARAWI resolves above the horizon (tracking closes in)
 *   0.28 – 0.58  the visor closes in around the view
 *   0.34 – 0.60  the kerb and tarmac rise in the foreground
 *   0.70 – 1.00  everything tilts away upward and the tarmac swallows the
 *                frame to black, which is where the page continues
 *
 * Those beats are on the stage's own clock. Between the title and the visor
 * the clock all but stops while the car takes the stage over the playing
 * film (CAR_SPAN of the scroll, see HeroCar); the telemetry keeps running.
 */

const STAGE_VH = 1000;
/** The stretch of the scroll the car drives in. */
const CAR_SPAN = [0.15, 0.85] as const;
/** Where the stage's clock is at the car's entry and exit. */
const INTRO_END = 0.24;
const OUTRO_START = 0.27;

/** Scroll progress → the stage's own clock, with the car's stretch held. */
function beats(p: number): number {
  const lead = CAR_SPAN[0] - 0.03;
  if (p <= lead) return lerp(0, INTRO_END, p / lead);
  if (p <= CAR_SPAN[1]) return lerp(INTRO_END, OUTRO_START, range(p, lead, CAR_SPAN[1]));
  return lerp(OUTRO_START, 1, range(p, CAR_SPAN[1], 1));
}

type Mote = { x: number; y: number; r: number; s: number; a: number };
/** Layered tyre smoke: position, radius, rise speed, phase and density. */
type Puff = { x: number; y: number; r: number; s: number; o: number; a: number };
const PLUME_SCALE = 0.5; // the plume is soft, so it draws at half resolution
/** Phones draw the plume coarser still and the motes at 1×: neither shows the difference. */
const PLUME_SCALE_TOUCH = 0.35;
const MOTES_DPR_TOUCH = 1;
const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

export function Hero() {
  const { hero, ui } = useContent();
  const rootRef = useRef<HTMLElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const visorRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const smokeRef = useRef<HTMLCanvasElement>(null);
  const plumeRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLHeadingElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLParagraphElement>(null);
  const speedRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    const film = filmRef.current;
    const root = rootRef.current;
    if (!film || !root) return;
    let onScreen = false;
    let active = true;
    let revealing = false;
    const shouldRun = () => active && onScreen && revealing && !document.hidden && !reduced;
    const sync = () => {
      if (!shouldRun()) {
        film.pause();
        return;
      }
      if (film.paused) void film.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      sync();
    });
    observer.observe(root);
    // The first frames begin as the smoke opens, not behind an opaque veil.
    const stopFrame = onFrame(() => {
      const p = beats(pinProgress(root).p);
      const next = p > 0.012 && p < 0.72;
      if (next === revealing) return;
      revealing = next;
      sync();
    });
    document.addEventListener("visibilitychange", sync);
    return () => {
      active = false;
      observer.disconnect();
      stopFrame();
      document.removeEventListener("visibilitychange", sync);
      film.pause();
    };
  }, [reduced]);

  // Smoke canvas size.
  useEffect(() => {
    const c = smokeRef.current;
    const plume = plumeRef.current;
    if (!c || !plume) return;
    const touch = isTouch();
    const scale = touch ? PLUME_SCALE_TOUCH : PLUME_SCALE;
    const sync = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, touch ? MOTES_DPR_TOUCH : 2);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      plume.width = Math.max(1, Math.round(plume.clientWidth * scale));
      plume.height = Math.max(1, Math.round(plume.clientHeight * scale));
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = smokeRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const moteColor = getComputedStyle(canvas).color;
    // One pre-drawn dot, stamped per mote: far cheaper in Safari than 140 arcs a frame.
    const dot = document.createElement("canvas");
    dot.width = dot.height = 32;
    const dctx = dot.getContext("2d");
    if (dctx) {
      dctx.fillStyle = moteColor;
      dctx.beginPath();
      dctx.arc(16, 16, 15.5, 0, Math.PI * 2);
      dctx.fill();
    }
    let seed = 11;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const motes: Mote[] = Array.from({ length: 140 }, () => ({
      x: rand(),
      y: rand(),
      r: 0.4 + rand() * 1.6,
      s: 0.3 + rand(),
      a: 0.2 + rand() * 0.6,
    }));
    // The plume behind the opening line: soft puffs stamped from one sprite.
    const plume = plumeRef.current;
    const plumeCtx = plume?.getContext("2d") ?? null;
    const puffs: Puff[] = Array.from({ length: 42 }, () => ({
      x: rand() * 2 - 1,
      y: rand(),
      r: 0.7 + rand() * 0.6,
      s: 0.045 + rand() * 0.04,
      o: rand(),
      a: 0.2 + rand() * 0.2,
    }));
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 128;
    const sctx = sprite.getContext("2d");
    if (sctx) {
      const palette = getComputedStyle(canvas);
      const g = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, palette.getPropertyValue("--smoke-core").trim());
      g.addColorStop(0.42, palette.getPropertyValue("--smoke-fringe").trim());
      g.addColorStop(1, "transparent");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 128, 128);
    }
    let clock = 0;
    let lastP = -1;
    let lastTime = 0;
    let previousSmokeP = 0;
    let gust = 0;

    const set = (el: HTMLElement | null, y: number, scale = 1, opacity = 1) => {
      if (!el) return;
      el.style.transform = `translate3d(0, ${y}vh, 0) scale(${scale})`;
      el.style.opacity = String(opacity);
    };

    return onFrame((time) => {
      const dt = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 1 / 60;
      lastTime = time;
      const root = rootRef.current;
      if (!root) return;
      const { p: raw, rect } = pinProgress(root);
      const p = beats(raw);

      if (rect.bottom < 0 || rect.top > window.innerHeight || document.hidden) return;

      // Smoke drifts every frame while it's visible.
      const veil = 1 - range(p, 0, 0.18);
      const clear = easeOutCubic(range(p, 0, 0.18));
      const direction = document.documentElement.dir === "rtl" ? -1 : 1;
      const velocity = (p - previousSmokeP) / Math.max(dt, 0.001);
      previousSmokeP = p;
      gust = lerp(gust, Math.max(-1, Math.min(1, velocity * 5)), Math.min(1, dt * 7));
      if (plume) plume.style.opacity = String(veil);
      if (veil > 0.001) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        const dpr = canvas.width / Math.max(1, w);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        for (const m of motes) {
          if (!reducedRef.current) {
            m.x += 0.006 * m.s * dt;
            m.y -= 0.004 * m.s * dt;
            if (m.x > 1) m.x -= 1;
            if (m.y < 0) m.y += 1;
          }
          ctx.globalAlpha = m.a * veil;
          const r = m.r * (1 + p * 4);
          ctx.drawImage(dot, m.x * w - r, (m.y - p * 0.6) * h - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;

        if (plume && plumeCtx) {
          if (!reducedRef.current) clock += dt;
          const size = Math.min(w, h, 1000) * 0.33;
          const ps = plume.width / Math.max(1, plume.clientWidth);
          plumeCtx.setTransform(ps, 0, 0, ps, 0, 0);
          plumeCtx.clearRect(0, 0, w, h);
          puffs.forEach((puff, i) => {
            // Each puff rises, swells and fades on a loop; the scroll then
            // takes them away one after another, swelling as they thin.
            const t = (clock * puff.s + puff.o) % 1;
            const start = (i / puffs.length) * 0.45;
            const left = 1 - range(clear, start, start + 0.55);
            const alpha = (0.55 + Math.sin(Math.PI * t) * 0.45) * puff.a * left;
            if (alpha < 0.004) return;
            const r = size * puff.r * (0.85 + 0.5 * Math.sin(Math.PI * t)) * (1 + clear * 0.55);
            const motion = reducedRef.current
              ? 0
              : Math.sin(t * 6 + puff.o * 20) * 0.04 + gust * 0.06;
            // Scroll parts the banks toward the edges; reverse scrolling
            // gathers them again, and the wind follows the page direction.
            const x = w / 2 + puff.x * w * (0.52 + clear * 0.4) + direction * motion * w;
            const y =
              (puff.y -
                clear * 0.26 -
                (reducedRef.current ? 0 : Math.sin(t * Math.PI * 2) * 0.035)) *
              h;
            plumeCtx.globalAlpha = alpha;
            plumeCtx.drawImage(sprite, x - r, y - r * 0.7, r * 2, r * 1.4);
          });
          plumeCtx.globalAlpha = 1;
        }
      }

      if (Math.abs(raw - lastP) < 0.00005) return;
      lastP = raw;

      const exit = range(p, 0.7, 1);
      const settle = easeOutCubic(range(p, 0, 0.5));

      // Veil clears upward.
      const veilEl = veilRef.current;
      if (veilEl) {
        veilEl.style.opacity = String(veil);
        // The smoke swells as it lifts; the words only lift, since Safari
        // redraws scaled text (and its glow) from scratch every frame.
        veilEl.style.transform = `translate3d(0, ${-range(p, 0, 0.18) * 24}vh, 0)`;
        if (plume) plume.style.transform = `scale(${1 + range(p, 0, 0.18) * 0.25})`;
      }
      canvas.style.opacity = String(veil);

      // Far → near, each faster than the one behind it.
      set(skyRef.current, lerp(0, -6, p) - exit * 14, lerp(1.14, 1, settle));
      const rim = easeOutCubic(range(p, 0.28, 0.58));
      set(visorRef.current, -exit * 44, lerp(1.6, 1, rim), rim);
      const ground = easeOutCubic(range(p, 0.34, 0.6));
      set(groundRef.current, lerp(36, 0, ground) - exit * 92);

      // Title: resolves (tracking closes in), then yields to the visor.
      const tIn = easeOutCubic(range(p, 0.08, 0.24));
      const tOut = range(p, 0.56, 0.68);
      const title = titleRef.current;
      const word = wordRef.current;
      if (title && word) {
        // It also steps aside before the car arrives.
        const yield_ = range(raw, CAR_SPAN[0] - 0.03, CAR_SPAN[0] + 0.01);
        title.style.opacity = String(tIn * (1 - tOut) * (1 - yield_));
        title.style.transform = `translate3d(0, ${-p * 6}vh, 0)`;
        // The blur runs on the GPU (will-change) and in half-pixel steps, so
        // Safari isn't re-rasterising the big title on every frame.
        const blur = tIn < 0.99 ? Math.round((1 - tIn) * 20) / 2 : 0;
        title.style.willChange = blur > 0 ? "filter, opacity, transform" : "";
        title.style.filter = blur > 0 ? `blur(${blur}px)` : "";
        word.style.letterSpacing = "0";
        word.style.marginRight = "0";
      }

      // Telemetry: the lap clock runs with the scroll; speed peaks and falls as the car stops.
      const hud = hudRef.current;
      if (hud) hud.style.opacity = String(range(p, 0.02, 0.1) * (1 - range(p, 0.62, 0.72)));
      const secs = raw * 93.4;
      if (clockRef.current) {
        clockRef.current.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(Math.floor(secs % 60)).padStart(2, "0")}.${String(Math.floor((secs % 1) * 1000)).padStart(3, "0")}`;
      }
      if (speedRef.current) {
        speedRef.current.textContent = String(
          Math.round(Math.sin(Math.PI * range(raw, 0.02, CAR_SPAN[1] + 0.05)) * 250),
        );
      }
    });
  }, []);

  return (
    <section
      id="top"
      ref={rootRef}
      aria-label={hero.name}
      className="relative"
      style={{ height: `${STAGE_VH}svh` }}
      // The opening is to be watched, not read: the music glides straight through it.
      data-music-stops=""
    >
      <div className="sticky top-0 h-screen-s overflow-hidden bg-background">
        <div ref={skyRef} className="absolute inset-0 will-change-transform">
          <img
            src={circuitUrl}
            alt=""
            aria-hidden="true"
            width={1792}
            height={1008}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <video
            ref={filmRef}
            src={filmUrl}
            poster={circuitUrl}
            loop
            muted
            playsInline
            preload="metadata"
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 size-full object-cover"
          />
        </div>
        {/* Outside the zooming layer: a gradient looks the same at any zoom, and
            Safari would otherwise repaint it at every new scale. */}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-background/55 via-background/20 to-background/85" />

        {/* Title sits above the circuit. */}
        <div
          ref={titleRef}
          className="pointer-events-none absolute inset-x-0 top-[22%] text-center md:top-[20%]"
          style={{ opacity: 0 }}
        >
          <h1
            ref={wordRef}
            dir="rtl"
            className="font-display text-hero text-foreground [text-shadow:0_4px_40px_rgb(0_0_0/0.5)]"
          >
            <span className="sr-only">{hero.name} — </span>
            {hero.title}
          </h1>
          <p className="mt-5 px-4 text-label font-bold text-foreground/85">{hero.sub}</p>
        </div>

        {/* The car, driven over the film. */}
        <HeroCar stageRef={rootRef} span={CAR_SPAN} />

        {/* The visor closing in around the view. */}
        <div
          ref={visorRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 will-change-transform bg-[radial-gradient(ellipse_78%_66%_at_50%_48%,transparent_58%,color-mix(in_oklab,var(--background)_92%,transparent)_100%)]"
          style={{ opacity: 0 }}
        />

        {/* Kerb and tarmac, with a black apron below so that when it climbs
            it fills the screen and hands straight over to the page below. */}
        <div
          ref={groundRef}
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[11svh] will-change-transform"
          style={{ transform: "translate3d(0, 36vh, 0)" }}
        >
          <div className="kerb h-[2.2svh] -skew-x-[30deg] scale-x-110" />
          <div className="h-full bg-linear-to-b from-card to-background" />
          <div className="absolute inset-x-0 top-full h-[110vh] bg-background" />
        </div>

        {/* Tyre smoke on the lens. */}
        <div
          ref={veilRef}
          aria-hidden="true"
          className="smoke pointer-events-none absolute inset-0"
        >
          <canvas ref={plumeRef} className="absolute inset-0 size-full" />
          <div className="smoke-copy absolute inset-x-0 top-1/2 -translate-y-1/2 px-4 text-center">
            <p className="text-label font-bold text-foreground/80">{hero.kicker}</p>
            <p className="mt-3 font-display text-[1.75rem] text-foreground/95">{hero.veil}</p>
            <span className="mt-5 inline-block animate-bounce text-foreground/70 motion-reduce:animate-none">
              ↓
            </span>
          </div>
        </div>
        <canvas
          ref={smokeRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full text-foreground"
        />

        {/* Telemetry HUD. */}
        <div
          ref={hudRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 text-[0.6875rem] font-bold text-foreground/75 sm:inset-6 md:text-label"
          style={{ opacity: 0 }}
        >
          <div className="brackets absolute inset-0 text-foreground/40" />
          <div className="absolute top-16 right-3 space-y-1 md:top-20 md:right-4">
            <p ref={clockRef} dir="ltr" className="font-mono tracking-[0.14em]">
              00:00.000
            </p>
            <p className="text-foreground/50">{ui.lapTime}</p>
          </div>
          <div className="absolute top-16 left-3 space-y-1 text-left md:top-20 md:left-4">
            <p>
              <span ref={speedRef} className="font-mono tracking-[0.14em] text-accent">
                0
              </span>{" "}
              {ui.kmh}
            </p>
            <p className="text-foreground/50">{ui.speed}</p>
          </div>
          <div className="absolute right-3 bottom-3 md:right-4 md:bottom-4">{hero.site}</div>
          <div className="absolute bottom-3 left-3 flex items-center gap-2 md:bottom-4 md:left-4">
            {ui.scroll}{" "}
            <span className="inline-block animate-bounce motion-reduce:animate-none">↓</span>
          </div>
        </div>
      </div>
    </section>
  );
}
