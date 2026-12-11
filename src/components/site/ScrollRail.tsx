import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { glideToPosition, onFrame, scrollToPosition } from "@/lib/scroll";

const MIN_THUMB = 36;

/**
 * The page's scrollbar, drawn as a race-HUD rail in place of the browser's:
 * a hairline track with a tick where each section starts, and an accent
 * thumb that widens and glows with scroll speed, shows the distance covered,
 * and settles back to a slim line when the page is still. Drag the thumb or
 * click the track to move. Touch screens keep their own overlay scrollbar.
 *
 * It sits on the right in both directions, where the browser's own was, and
 * is pointer-only: keyboard and wheel scrolling are unchanged. Styles are
 * written from the shared frame loop, so scrolling never re-renders it.
 */
export function ScrollRail() {
  const reduced = useReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLSpanElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const ticksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    const thumb = thumbRef.current;
    const core = coreRef.current;
    const readout = readoutRef.current;
    const ticks = ticksRef.current;
    if (!rail || !thumb || !core || !readout || !ticks) return;
    if (!matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    root.classList.add("has-scroll-rail");
    rail.hidden = false;

    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"));
    let starts: number[] = [];
    let layoutKey = "";
    let trackH = 0;
    let thumbH = MIN_THUMB;
    let max = 1;
    let lastY = window.scrollY;
    let lastTime: number | null = null;
    let speed = 0;
    let lastMove = -1e9;
    let hovering = false;
    let drag: { grab: number } | null = null;
    let activeTick = -1;

    const measure = () => {
      trackH = rail.clientHeight;
      max = Math.max(1, root.scrollHeight - innerHeight);
      thumbH = Math.max(MIN_THUMB, (innerHeight / root.scrollHeight) * trackH);
      thumb.style.height = `${thumbH}px`;
      starts = sections.map((s) => s.getBoundingClientRect().top + window.scrollY);
      ticks.replaceChildren(
        ...starts.map((top) => {
          const tick = document.createElement("span");
          tick.className =
            "absolute h-px w-2 bg-foreground/45 transition-[width,background-color] duration-300 ltr:end-0 rtl:start-0";
          tick.style.top = `${(Math.min(1, top / max) * (trackH - thumbH) + thumbH / 2).toFixed(1)}px`;
          return tick;
        }),
      );
      activeTick = -1;
    };

    const toScroll = (thumbTop: number) =>
      Math.min(1, Math.max(0, thumbTop / Math.max(1, trackH - thumbH))) * max;

    const onThumbDown = (event: PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      thumb.setPointerCapture(event.pointerId);
      drag = { grab: event.clientY - thumb.getBoundingClientRect().top };
    };
    const onThumbMove = (event: PointerEvent) => {
      if (!drag) return;
      const top = event.clientY - rail.getBoundingClientRect().top - drag.grab;
      scrollToPosition(toScroll(top));
    };
    const onThumbUp = (event: PointerEvent) => {
      drag = null;
      if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
    };
    const onTrackDown = (event: PointerEvent) => {
      if (event.target instanceof Node && thumb.contains(event.target)) return;
      const top = event.clientY - rail.getBoundingClientRect().top - thumbH / 2;
      glideToPosition(toScroll(top));
    };
    const onEnter = () => (hovering = true);
    const onLeave = () => (hovering = false);
    thumb.addEventListener("pointerdown", onThumbDown);
    thumb.addEventListener("pointermove", onThumbMove);
    thumb.addEventListener("pointerup", onThumbUp);
    thumb.addEventListener("pointercancel", onThumbUp);
    rail.addEventListener("pointerdown", onTrackDown);
    rail.addEventListener("pointerenter", onEnter);
    rail.addEventListener("pointerleave", onLeave);

    const off = onFrame((time) => {
      const key = `${root.scrollHeight}:${innerHeight}:${rail.clientHeight}`;
      if (key !== layoutKey) {
        layoutKey = key;
        measure();
      }
      const dt = lastTime === null ? 16 : Math.max(1, time - lastTime);
      lastTime = time;
      const y = window.scrollY;
      const moved = Math.abs(y - lastY);
      lastY = y;
      if (moved > 0.5) lastMove = time;
      // Pixels per frame at 60 fps, smoothed: fast flicks swell the thumb.
      speed += ((moved / dt) * 16 - speed) * 0.15;
      const busy = hovering || drag !== null || time - lastMove < 900;
      const energy = reduced ? 0 : Math.min(1, speed / 60);

      const progress = Math.min(1, Math.max(0, y / max));
      thumb.style.transform = `translate3d(0, ${(progress * (trackH - thumbH)).toFixed(1)}px, 0)`;
      core.style.width = `${busy || reduced ? 4 + energy * 3 : 3}px`;
      core.style.opacity = busy ? "1" : "0.75";
      core.style.boxShadow = `0 0 ${(4 + energy * 18).toFixed(1)}px color-mix(in oklab, var(--color-accent) ${Math.round(35 + energy * 50)}%, transparent)`;
      readout.textContent = `${Math.round(progress * 100)}%`;
      readout.style.opacity = busy ? "1" : "0";

      const mid = y + innerHeight * 0.5;
      let active = -1;
      starts.forEach((s, i) => {
        if (s <= mid) active = i;
      });
      if (active !== activeTick) {
        const all = ticks.children;
        all[activeTick]?.classList.remove("w-3.5", "bg-accent");
        all[active]?.classList.add("w-3.5", "bg-accent");
        activeTick = active;
      }
    });

    return () => {
      off();
      root.classList.remove("has-scroll-rail");
      rail.hidden = true;
      thumb.removeEventListener("pointerdown", onThumbDown);
      thumb.removeEventListener("pointermove", onThumbMove);
      thumb.removeEventListener("pointerup", onThumbUp);
      thumb.removeEventListener("pointercancel", onThumbUp);
      rail.removeEventListener("pointerdown", onTrackDown);
      rail.removeEventListener("pointerenter", onEnter);
      rail.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  return (
    <div
      ref={railRef}
      hidden
      aria-hidden="true"
      className="group fixed top-3 bottom-3 z-50 w-5 cursor-pointer select-none ltr:end-1 rtl:start-1"
    >
      <span className="absolute inset-y-0 w-px bg-foreground/30 transition-colors group-hover:bg-foreground/50 ltr:end-0 rtl:start-0" />
      <div ref={ticksRef} className="absolute inset-0" />
      <div
        ref={thumbRef}
        className="absolute top-0 flex w-5 cursor-grab touch-none will-change-transform ltr:justify-end rtl:justify-start active:cursor-grabbing ltr:end-0 rtl:start-0"
      >
        <span
          ref={readoutRef}
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 font-mono text-[10px] tabular-nums text-accent opacity-0 transition-opacity duration-300 ltr:end-full ltr:me-1 rtl:start-full rtl:ms-1"
        />
        <span
          ref={coreRef}
          className="h-full w-0.5 rounded-full bg-accent transition-[width,opacity] duration-300 ease-out"
        />
      </div>
    </div>
  );
}
