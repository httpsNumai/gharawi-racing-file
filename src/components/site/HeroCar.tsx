import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import sheetUrl from "@/assets/car-reference.png";
import topUrl from "@/assets/car-reference-top.png";
import modelUrl from "@/assets/free__dodge_challenger_srt.glb";
import { clamp, lerp, range } from "@/lib/math";
import { onFrame } from "@/lib/scroll";
import type { CarScene } from "./carScene";
import { COVER_IN, LAUNCH } from "./carTimeline";

/**
 * The car, driven over the opening film. A transparent WebGL canvas layered
 * inside the Hero's pinned stage (src/components/site/carScene.ts): across
 * the stage's `span` the car rolls into place as its lamps flicker on, the
 * camera sweeps once round it, and it pulls away past the camera, all while
 * the film plays behind it.
 *
 * Its exit is the hand-over to the next section: the car pulls away toward
 * the viewer and drives under the camera, its top filling the screen while
 * the hero scrolls off and the next section pins in behind it, then its tail
 * passes and reveals that section. So the canvas lives in a fixed layer above
 * both sections, with a dark backing that only shows while the car covers
 * the screen, so not even a very wide window glimpses the seam.
 *
 * The scene starts loading when the visitor first scrolls (or shortly after
 * the page settles), renders from the shared frame loop, and simply stays
 * away if WebGL is missing. It is scroll-driven and animates even when the
 * visitor's system asks for reduced motion: the site owner chose to keep
 * the car's drive and its hand-over the same for every visitor.
 */

/** Scroll, in screen heights, around the end of the hero for the exit. */
const COVER_BEFORE_END = 0.2;
const REVEAL_AFTER = 0.8;

const LOAD_AFTER_MS = 2500;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

export function HeroCar({
  stageRef,
  span,
}: {
  stageRef: RefObject<HTMLElement | null>;
  span: readonly [number, number];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [from, to] = span;
  // The fixed layer is portalled to <body> once on the client.
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => setLayer(document.body), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scrim = scrimRef.current;
    const back = backRef.current;
    const fixedLayer = layerRef.current;
    if (!canvas || !scrim || !back || !fixedLayer) return;

    let api: CarScene | null = null;
    let cancelled = false;
    let started = false;
    let lastP = -1;
    let lastTime = 0;
    let w = 0;
    let h = 0;

    // Builds the scene (the files come from the browser's cache after the
    // first time). The model is loaded afresh for each build, because a
    // build restyles it.
    let building = false;
    const build = () => {
      if (building) return;
      building = true;
      Promise.all([import("./carScene"), loadImage(sheetUrl), loadImage(topUrl)])
        .then(async ([mod, side, top]) => {
          const model = await mod.loadCarModel(modelUrl);
          if (cancelled) return;
          const scene = await mod.createCarScene(canvas, { side, top }, model);
          if (cancelled) scene.dispose();
          else {
            api = scene;
            // Size it and draw the current scroll position straight away.
            w = 0;
            h = 0;
            lastP = -1;
          }
        })
        .catch(() => {
          // No WebGL or no files: the film carries the stage on its own.
        })
        .finally(() => {
          building = false;
        });
    };
    const start = () => {
      if (started) return;
      started = true;
      build();
    };
    const timer = window.setTimeout(start, LOAD_AFTER_MS);

    // iPhone Safari can take a page's WebGL context away (memory pressure,
    // a GPU reset, the tab going to the background). The canvas then freezes
    // and blanks; asking for it back and rebuilding brings the car back at
    // the current scroll position instead of leaving it gone.
    const onLost = (event: Event) => {
      event.preventDefault();
      api = null;
    };
    const onRestored = () => {
      if (started) build();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    const stop = onFrame((time) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const vh = window.innerHeight;
      const pin = Math.max(1, rect.height - vh); // scroll while the hero is pinned
      const y = -rect.top; // scroll into the hero
      if (!started && y > pin * 0.002) start();
      if (!api) return;
      const dt = clamp((time - (lastTime || time)) / 1000, 0, 0.05);
      lastTime = time;

      // Scroll → the car's clock. The orbit runs through the hero's car span;
      // from the launch on, the clock runs evenly to just past the moment the
      // next section has pinned, so the car's pace follows the scroll.
      const yFrom = pin * from;
      const yLaunch = pin * (from + (to - from) * LAUNCH);
      const yIn = pin - COVER_BEFORE_END * vh; // covered from here…
      const yOut = pin + vh; // …until the next section is fully in place
      const yEnd = yOut + REVEAL_AFTER * vh;
      let p: number;
      if (y < yLaunch) p = LAUNCH * range(y, yFrom, yLaunch);
      else p = lerp(LAUNCH, 1, range(y, yLaunch, yEnd));

      // The backing follows the scroll itself: solid for the whole stretch
      // where the sections change over, behind the car.
      const cover = range(y, yIn - 0.15 * vh, yIn) * (1 - range(y, yOut, yOut + 0.1 * vh));
      back.style.opacity = String(cover);
      back.style.visibility = cover > 0 ? "visible" : "hidden";

      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      const resized = cw !== w || ch !== h;
      if (resized) {
        w = cw;
        h = ch;
        api.resize(cw, ch);
      }
      const moved = Math.abs(p - lastP) > 0.00001;
      if (!moved && !resized && !api.busy()) return;
      lastP = p;
      api.update(p, dt);
      // Off screen entirely when the car isn't showing, so phones don't keep
      // compositing a full-screen 3D layer over the rest of the page.
      fixedLayer.style.visibility =
        Number(canvas.style.opacity) > 0.001 || cover > 0 ? "visible" : "hidden";
      scrim.style.opacity =
        p < LAUNCH ? canvas.style.opacity : String(1 - range(p, LAUNCH, COVER_IN));
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      stop();
      api?.dispose();
      api = null;
    };
  }, [stageRef, from, to, layer]);

  return (
    <>
      {/* Settles the footage down behind the car so it reads as one shot. */}
      <div
        ref={scrimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_55%,color-mix(in_oklab,var(--background)_72%,transparent),color-mix(in_oklab,var(--background)_35%,transparent)_70%,transparent_100%)]"
        style={{ opacity: 0 }}
      />
      {layer &&
        createPortal(
          <div
            ref={layerRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-[35] h-lvh"
            style={{ visibility: "hidden" }}
          >
            <div
              ref={backRef}
              className="absolute inset-0 bg-background"
              style={{ opacity: 0, visibility: "hidden" }}
            />
            <canvas ref={canvasRef} className="absolute inset-0 block size-full opacity-0" />
          </div>,
          layer,
        )}
    </>
  );
}
