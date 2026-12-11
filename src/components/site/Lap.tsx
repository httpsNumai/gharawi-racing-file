import { useEffect, useRef, useState } from "react";
import { useContent } from "@/i18n";
import { clamp, easeOutCubic, pinProgress, range } from "@/lib/math";
import { onFrame } from "@/lib/scroll";

/**
 * The journey, drawn as one lap. The section pins while the four sectors of
 * the circuit ink themselves one after another, a car riding the sector
 * being drawn; the lap completion ticks up to 100%. The circuit is a
 * schematic, not a map of a real track.
 */

const SECTION_VH = 380;
const WINDOW = [0.06, 0.92] as const;

/** The music-driven scroll pauses as each sector finishes drawing, with its text up. */
const MUSIC_STOPS = [0, 1, 2, 3]
  .map((i) => (WINDOW[0] + ((i + 0.95) / 4) * (WINDOW[1] - WINDOW[0])).toFixed(4))
  .join(",");

const LEGS = [
  "M240 470 L760 470 C840 470 880 430 860 380",
  "M860 380 C840 330 760 340 740 290 C720 240 800 200 900 210 C1000 220 1060 170 1020 120",
  "M1020 120 C990 70 900 80 820 100 L520 150 C440 165 430 230 500 260",
  "M500 260 C580 290 600 350 520 370 L300 360 C200 355 140 400 160 440 C170 465 200 470 240 470",
];

const NODES = [
  { x: 240, y: 470, dx: 0, dy: 44 },
  { x: 860, y: 380, dx: 44, dy: 6 },
  { x: 1020, y: 120, dx: 44, dy: 6 },
  { x: 500, y: 260, dx: -44, dy: 6 },
];

export function Lap() {
  const { journey, ui } = useContent();
  const rootRef = useRef<HTMLElement>(null);
  const legRefs = useRef<SVGPathElement[]>([]);
  const carRef = useRef<SVGGElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const [leg, setLeg] = useState(0);

  useEffect(() => {
    let lastP = -1;
    let current = 0;
    return onFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      const { p, rect, vh } = pinProgress(root);
      if (rect.bottom < 0 || rect.top > vh) return;
      if (Math.abs(p - lastP) < 0.00005) return;
      lastP = p;

      const u = range(p, WINDOW[0], WINDOW[1]) * LEGS.length;
      const s = clamp(Math.floor(u), 0, LEGS.length - 1);
      if (s !== current) {
        current = s;
        setLeg(s);
      }
      legRefs.current.forEach((path, i) => {
        const k = easeOutCubic(clamp(u - i));
        path.style.strokeDashoffset = String(1 - k);
        if (i === s) {
          const pt = path.getPointAtLength(path.getTotalLength() * k);
          carRef.current?.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
        }
      });
      if (pctRef.current) {
        pctRef.current.textContent = String(Math.round((u / LEGS.length) * 100));
      }
    });
  }, []);

  const current = journey.legs[leg] ?? journey.legs[0];

  return (
    <section
      ref={rootRef}
      id="journey"
      aria-labelledby="journey-title"
      className="relative bg-background"
      style={{ height: `${SECTION_VH}svh` }}
      data-music-stops={MUSIC_STOPS}
    >
      <div className="sticky top-0 flex h-screen-s flex-col overflow-hidden px-4 pt-20 pb-8 sm:px-6 md:px-[6vw] md:pt-24">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-label font-extrabold text-accent">{journey.eyebrow}</p>
            <h2 id="journey-title" className="mt-3 font-display text-display text-foreground">
              {journey.heading}
            </h2>
          </div>
          <p className="text-label font-bold text-muted-foreground">
            {ui.lapDone}{" "}
            <span dir="ltr" className="font-mono text-foreground tabular-nums">
              <span ref={pctRef}>0</span>%
            </span>
          </p>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center" dir="ltr">
          <svg
            viewBox="0 0 1200 600"
            className="h-auto max-h-full w-full"
            role="img"
            aria-label={ui.lapAria}
          >
            {/* The tarmac, then a dashed racing line, then the inked sectors. */}
            {LEGS.map((d, i) => (
              <path
                key={`t${i}`}
                d={d}
                fill="none"
                strokeWidth="26"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-card"
              />
            ))}
            {LEGS.map((d, i) => (
              <path
                key={`g${i}`}
                d={d}
                fill="none"
                strokeWidth="1.5"
                strokeDasharray="3 8"
                className="stroke-foreground/20"
              />
            ))}
            {LEGS.map((d, i) => (
              <path
                key={i}
                ref={(el) => {
                  if (el) legRefs.current[i] = el;
                }}
                d={d}
                pathLength={1}
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="1 1"
                strokeDashoffset="1"
                className={i === LEGS.length - 1 ? "stroke-foreground" : "stroke-accent"}
              />
            ))}

            {/* Start / finish line. */}
            <g transform="translate(232 455)">
              {Array.from({ length: 8 }, (_, i) => (
                <rect
                  key={i}
                  x={(i % 2) * 8}
                  y={Math.floor(i / 2) * 7.5}
                  width="8"
                  height="7.5"
                  className={
                    (i + Math.floor(i / 2)) % 2 === 0 ? "fill-foreground" : "fill-background"
                  }
                />
              ))}
            </g>

            <g fontFamily="IBM Plex Mono, monospace" fontSize="15" letterSpacing="2">
              {NODES.map((n, i) => (
                <text
                  key={i}
                  x={n.x + n.dx}
                  y={n.y + n.dy}
                  textAnchor="middle"
                  className={i <= leg ? "fill-foreground" : "fill-muted-foreground"}
                >
                  0{i + 1}
                </text>
              ))}
            </g>

            <g ref={carRef} transform="translate(240 470)">
              <circle r="14" className="fill-primary" opacity="0.45" />
              <circle r="5.5" className="fill-foreground" />
            </g>
          </svg>
        </div>

        {/* Current stage. */}
        <div className="grid gap-4 border-t border-border pt-5 md:grid-cols-[auto_1fr_auto] md:items-end md:gap-10">
          <p className="text-label font-extrabold text-accent">
            {ui.stage}{" "}
            <span className="font-mono">
              {leg + 1}/{journey.legs.length}
            </span>
          </p>
          <div
            key={leg}
            className="animate-[leg-in_0.6s_cubic-bezier(0.2,0.7,0.1,1)]"
            aria-live="polite"
          >
            <h3 className="font-display text-[1.5rem] text-foreground md:text-[1.875rem]">
              {current?.title}
            </h3>
            <p className="mt-1 max-w-[40rem] text-body text-foreground/70">{current?.body}</p>
          </div>
          <div className="flex gap-1.5" aria-hidden="true">
            {journey.legs.map((_, i) => (
              <span
                key={i}
                className={`h-1 w-8 rounded-full transition-colors duration-500 ${i <= leg ? "bg-accent" : "bg-foreground/15"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
