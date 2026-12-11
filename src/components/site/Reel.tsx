import { useEffect, useRef } from "react";
import muscleUrl from "@/assets/challenger-pitlane.jpg";
import driverUrl from "@/assets/driver-suit.jpg";
import podiumUrl from "@/assets/driver-trophy.jpg";
import coupeUrl from "@/assets/gharawi-m2-pitlane.jpg";
import crewUrl from "@/assets/gharawi-team.jpg";
import type { ReelKey } from "@/content";
import { useContent } from "@/i18n";
import { clamp, lerp, pinProgress, range } from "@/lib/math";
import { onFrame } from "@/lib/scroll";
import { REVEAL_AFTER } from "./carTimeline";

/**
 * The driver's file as a reel of stills. The section pins and the reel
 * slides sideways with the scroll, towards the reading direction's end (the
 * maths mirrors for Arabic and English); the frame nearest the focus line is in focus, the
 * rest dim back, and each picture drifts against its frame. The row starts
 * at the reading edge (not centred), so the intro stays on screen however
 * narrow the window, and the reel passes underneath it.
 *
 * The section arrives under the hero car's exit, so the reel holds on its
 * first frame until the car has cleared the screen and a beat longer, then
 * slides, and holds again on the last frame. The focus travels with the
 * reel, from the first frame to the last, so the counter runs 01 to 05.
 */

/** Screen heights the first frame holds after pinning: the car's reveal, then a beat. */
const HOLD_START = REVEAL_AFTER + 0.4;
/** Screen heights of sliding, start to end. */
const TRAVEL = 2.2;
/** Screen heights the last frame holds before the section unpins. */
const HOLD_END = 0.4;
/** One screen to pin, then the holds and the slide. */
const SECTION_VH = 100 * (1 + HOLD_START + TRAVEL + HOLD_END);

/**
 * Where along the pinned stretch (0 to 1) each frame is in focus, for the
 * music-driven scroll to pause on: `k` is how far through the slide the
 * frame is in focus. Until the reel is measured, the frames are taken as
 * evenly spaced.
 */
function musicStops(ks: number[]): string {
  const span = SECTION_VH / 100 - 1;
  return ks.map((k) => ((HOLD_START + TRAVEL * k) / span).toFixed(4)).join(",");
}

/** Crop uploaded landscape photos to the same portrait frame as the other stills. */
const CROP: Partial<Record<ReelKey, string>> = {
  crew: "object-[48%_50%]",
};

/** Widths for the portrait frames; native frames bring their own. */
const CARD_W = "w-[70vw] sm:w-[44vw] md:w-[clamp(16rem,24vw,23rem)]";

/** Photos shown at their own proportions, never cropped. */
const NATIVE: Partial<
  Record<ReelKey, { card: string; frame: string; w: number; h: number }>
> = {
  coupe: {
    card: "max-md:w-[92vw] md:w-[clamp(24rem,36vw,38rem)]",
    frame: "aspect-[16/9]",
    w: 1600,
    h: 900,
  },
};

const IMAGES: Record<ReelKey, string> = {
  driver: driverUrl,
  podium: podiumUrl,
  muscle: muscleUrl,
  crew: crewUrl,
  coupe: coupeUrl,
};

export function Reel() {
  const { profile, reel } = useContent();
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const cardRefs = useRef<HTMLLIElement[]>([]);
  const imgRefs = useRef<HTMLImageElement[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let lastP = -1;
    let lastDir = "";
    let tx = 0;
    return onFrame(() => {
      const root = rootRef.current;
      const track = trackRef.current;
      if (!root || !track) return;
      const { p, rect, vh } = pinProgress(root);
      const scrolled = p * Math.max(1, rect.height - vh);
      if (rect.bottom < 0 || rect.top > vh) return;
      const rtl = document.documentElement.dir !== "ltr";
      const dir = rtl ? "rtl" : "ltr";
      if (Math.abs(p - lastP) < 0.00005 && dir === lastDir) return;
      lastP = p;
      lastDir = dir;

      const vw = document.documentElement.clientWidth;
      const k = range(scrolled, HOLD_START * vh, (HOLD_START + TRAVEL) * vh);
      // Measure the track where it would sit untransformed (its rect minus
      // the translation already applied), then travel until the last card
      // sits 6% in from the far edge.
      const box = track.getBoundingClientRect();
      const travel = rtl
        ? Math.max(0, vw * 0.06 - (box.right - tx - track.scrollWidth))
        : Math.max(0, box.left - tx + track.scrollWidth - vw * 0.94);
      const shift = (rtl ? 1 : -1) * travel;
      tx = k * shift;
      track.style.transform = `translate3d(${tx}px, 0, 0)`;

      // The focus runs from the first frame's centre (where it sits before
      // the slide) to the last frame's (where it ends up), in step with the
      // slide, so the frame being counted is the one in focus.
      const cards = cardRefs.current;
      // Measured after the slide above, so take it back off: where each
      // frame sits before any slide.
      const centre = (card: HTMLLIElement | undefined) => {
        if (!card) return 0;
        const r = card.getBoundingClientRect();
        return r.left + r.width / 2 - tx;
      };
      const focusX = lerp(centre(cards[0]), centre(cards[cards.length - 1]) + shift, k);

      // Each frame is in focus where the focus line meets it: from the
      // formula above, at k = (its centre - first's) / (last's - first's).
      const first = centre(cards[0]);
      const reach = centre(cards[cards.length - 1]) - first;
      if (reach !== 0) {
        const stops = musicStops(cards.map((card) => clamp((centre(card) - first) / reach)));
        if (root.dataset["musicStops"] !== stops) root.dataset["musicStops"] = stops;
      }

      let nearest = 0;
      let best = Infinity;
      cardRefs.current.forEach((card, i) => {
        const r = card.getBoundingClientRect();
        const off = (r.left + r.width / 2 - focusX) / vw;
        const a = clamp(Math.abs(off) * 1.6);
        card.style.opacity = String(1 - a * 0.55);
        card.style.transform = `scale(${1 - a * 0.07})`;
        const img = imgRefs.current[i];
        // A picture shown at its own proportions must not drift out of its frame.
        if (img)
          img.style.transform = img.dataset["native"]
            ? "none"
            : `translate3d(${off * -60}px, 0, 0) scale(1.15)`;
        if (Math.abs(off) < best) {
          best = Math.abs(off);
          nearest = i;
        }
      });
      if (barRef.current) barRef.current.style.transform = `scaleX(${k})`;
      if (countRef.current) countRef.current.textContent = `0${nearest + 1}`;
    });
  }, []);

  return (
    <section
      ref={rootRef}
      id="profile"
      aria-labelledby="profile-title"
      className="relative bg-background"
      style={{ height: `${SECTION_VH}svh` }}
      data-music-stops={musicStops(reel.map((_, i) => i / Math.max(1, reel.length - 1)))}
    >
      <div className="sticky top-0 flex h-screen-s flex-col justify-center overflow-hidden pt-16 md:flex-row md:items-center md:justify-start md:pt-0">
        {/* The intro holds its ground: the reel slides underneath it,
            fading out along its inner edge. */}
        <div className="relative z-10 shrink-0 px-4 sm:px-6 md:flex md:w-[34vw] md:flex-col md:justify-center md:self-stretch md:bg-background md:ps-[6vw] md:pe-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-full w-24 from-background to-transparent max-md:hidden ltr:bg-linear-to-r rtl:bg-linear-to-l"
          />
          <p className="text-label font-extrabold text-accent">{profile.eyebrow}</p>
          <h2 id="profile-title" className="mt-4 font-display text-display text-foreground">
            {profile.heading}
          </h2>
          <p className="mt-5 max-w-[26rem] text-body text-foreground/70 max-md:hidden">
            {profile.body}
          </p>
          <div
            className="mt-8 flex items-center gap-4 font-mono text-label text-muted-foreground max-md:hidden"
            aria-hidden="true"
          >
            <span dir="ltr">
              <span ref={countRef} className="text-foreground">
                01
              </span>{" "}
              / 0{reel.length}
            </span>
            <span className="relative h-px w-32 bg-foreground/15">
              <span
                ref={barRef}
                className="absolute inset-0 bg-accent ltr:origin-left rtl:origin-right"
                style={{ transform: "scaleX(0)" }}
              />
            </span>
          </div>
        </div>

        {/* On wide screens the row starts clear of the intro's fading edge
            (w-24), so the first frame shows in full before the slide. */}
        <ol
          ref={trackRef}
          className="mt-8 flex gap-5 ps-4 will-change-transform sm:ps-6 md:mt-0 md:gap-7 md:ps-24"
        >
          {reel.map((entry, i) => (
            <li
              key={entry.key}
              ref={(el) => {
                if (el) cardRefs.current[i] = el;
              }}
              className={`shrink-0 origin-bottom ${
                NATIVE[entry.key]?.card ?? CARD_W
              }`}
            >
              <figure>
                <div
                  className={`relative overflow-hidden rounded-[6px] bg-card ${
                    NATIVE[entry.key]?.frame ?? "aspect-[3/4]"
                  }`}
                >
                  <img
                    ref={(el) => {
                      if (el) imgRefs.current[i] = el;
                    }}
                    // Not lazy: the reel slides sideways, so lazy pictures can arrive after their frame is in view.
                    src={IMAGES[entry.key]}
                    alt={`${entry.title}: ${entry.body}`}
                    width={NATIVE[entry.key]?.w ?? 900}
                    height={NATIVE[entry.key]?.h ?? 1200}
                    data-native={NATIVE[entry.key] ? "1" : undefined}
                    fetchPriority="low"
                    decoding="async"
                    className={`size-full object-cover will-change-transform ${
                      CROP[entry.key] ?? ""
                    }`}
                  />
                  <span className="absolute top-3 start-3 rounded-[3px] bg-background/70 px-2 py-1 text-[0.6875rem] font-bold text-foreground backdrop-blur">
                    {entry.tag}
                  </span>
                </div>
                <figcaption className="mt-4 flex gap-4">
                  <span className="font-mono text-label text-accent">0{i + 1}</span>
                  <span>
                    <span className="block font-display text-[1.375rem] leading-tight text-foreground">
                      {entry.title}
                    </span>
                    <span className="mt-1.5 block text-[0.875rem] leading-relaxed text-foreground/65">
                      {entry.body}
                    </span>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
