import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Music2, Pause, Play } from "lucide-react";
import musicUrl from "@/assets/background_music.mp3";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useContent } from "@/i18n";
import { musicScrollTarget, type MusicScrollAnchor, type MusicStop } from "@/lib/music-scroll";
import { readMusicStops } from "@/lib/music-stops";
import { onFrame, scrollToPosition } from "@/lib/scroll";

export function Soundtrack() {
  const { ui } = useContent();
  const reduced = useReducedMotion();
  const audioRef = useRef<HTMLAudioElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const wantedRef = useRef(false);
  const cruiseRef = useRef(false);
  /** Page position and song time when the soundtrack last took the wheel. */
  const anchorRef = useRef<MusicScrollAnchor>({ top: 0, time: 0 });
  const controlRef = useRef<HTMLButtonElement>(null);
  const [enabled, setEnabled] = useState(false);
  // Below the desktop layout (Tailwind's lg) the control moves into the
  // header, beside the menu, so it never covers the text on a phone.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const place = () =>
      setSlot(desktop.matches ? null : document.querySelector<HTMLElement>("[data-music-slot]"));
    place();
    desktop.addEventListener("change", place);
    return () => desktop.removeEventListener("change", place);
  }, []);
  const compact = slot !== null;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    let level = 0;
    let active: HTMLElement | null = null;
    const bins = new Uint8Array(128);
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"));
    let pending = false;
    let lastTime: number | null = null;
    // The element's currentTime advances in coarse steps, so the page follows a
    // frame-rate clock that is pulled toward it instead of stepping with it.
    let clock = 0;
    // Reading stops, re-read now and then while the music drives, so late
    // images or a turned phone never leave a stop in the wrong place.
    let stops: MusicStop[] = [];
    let stopsReadAt = -Infinity;
    const finish = () => {
      cruiseRef.current = false;
      wantedRef.current = false;
      setEnabled(false);
      scrollToPosition(Math.max(0, document.documentElement.scrollHeight - innerHeight));
    };
    const onEnded = () => {
      if (cruiseRef.current) finish();
      else {
        wantedRef.current = false;
        setEnabled(false);
      }
    };
    audio.addEventListener("ended", onEnded);
    // Only real scrolling hands control back: a swipe, the wheel, a
    // navigation key, or a mouse press (the scrollbar). A tap on a phone, or
    // a finger resting on the screen, leaves the music in charge.
    const takeOver = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
      if (event.type !== "wheel" && event.target instanceof Node && controlRef.current?.contains(event.target)) return;
      if (event instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Tab"].includes(event.key)) return;
      cruiseRef.current = false;
    };
    window.addEventListener("wheel", takeOver, { passive: true });
    window.addEventListener("touchmove", takeOver, { passive: true });
    window.addEventListener("pointerdown", takeOver, { passive: true });
    window.addEventListener("keydown", takeOver);
    let resting = false;
    const off = onFrame((time) => {
      const deltaMs = lastTime === null ? 0 : time - lastTime;
      lastTime = time;
      // Nothing to do while the music is off and the meter has settled: no
      // per-frame layout reads, which phones feel on every scroll frame.
      if (!wantedRef.current && audio.paused) {
        if (resting) return;
        if (level < 0.001) {
          resting = true;
          active?.style.removeProperty("--music-beat");
          active = null;
          const idleBars = meterRef.current?.children;
          if (idleBars) for (const bar of Array.from(idleBars)) if (bar instanceof HTMLElement) bar.style.transform = "scaleY(0.18)";
          return;
        }
      } else resting = false;
      const competing = Array.from(document.querySelectorAll("video")).some(
        (video) => !video.paused && !video.muted && video.volume > 0,
      );
      const run = wantedRef.current && !document.hidden && !competing;
      if (!run) audio.pause();
      else if (audio.paused && !pending) {
        pending = true;
        void audio.play().catch(() => {
          wantedRef.current = false;
          setEnabled(false);
        }).finally(() => { pending = false; });
      }
      let energy = 0;
      if (!audio.paused && analyserRef.current) {
        analyserRef.current.getByteFrequencyData(bins);
        for (let i = 1; i < 9; i++) energy += (bins[i] ?? 0) / (255 * 8);
      }
      level += (energy - level) * (energy > level ? 0.6 : 0.12);
      if (audio.paused) clock = audio.currentTime;
      else {
        clock += Math.min(0.1, deltaMs / 1000) * audio.playbackRate;
        const drift = audio.currentTime - clock;
        clock = Math.abs(drift) > 0.3 ? audio.currentTime : clock + drift * 0.08;
      }
      if (cruiseRef.current && !reduced && run && !audio.paused) {
        const bottom = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        // Some phone browsers report the length late; what is buffered says it sooner.
        const duration = Number.isFinite(audio.duration)
          ? audio.duration
          : audio.seekable.length
            ? audio.seekable.end(audio.seekable.length - 1)
            : Number.NaN;
        if (time - stopsReadAt > 500) {
          stops = readMusicStops();
          stopsReadAt = time;
        }
        const target = musicScrollTarget({ anchor: anchorRef.current, time: clock, duration, bottom, stops });
        // Only ever forward, so a late correction never drags the page back up.
        if (target !== null && target > window.scrollY) scrollToPosition(target);
      }
      const next = sections.find((section) => {
        const rect = section.getBoundingClientRect();
        return rect.top <= innerHeight * 0.55 && rect.bottom > innerHeight * 0.55;
      }) ?? null;
      if (next !== active) {
        active?.style.removeProperty("--music-beat");
        active = next;
      }
      active?.style.setProperty("--music-beat", String(reduced ? 0 : level));
      const bars = meterRef.current?.children;
      if (bars) Array.from(bars).forEach((bar, i) => {
        if (bar instanceof HTMLElement) {
          const value = audio.paused ? 0.18 : Math.max(0.18, (bins[2 + i * 4] ?? 0) / 255);
          bar.style.transform = `scaleY(${reduced ? 0.5 : value})`;
        }
      });
    });
    return () => {
      off();
      audio.removeEventListener("ended", onEnded);
      window.removeEventListener("wheel", takeOver);
      window.removeEventListener("touchmove", takeOver);
      window.removeEventListener("pointerdown", takeOver);
      window.removeEventListener("keydown", takeOver);
      audio.pause();
      active?.style.removeProperty("--music-beat");
    };
  }, [reduced]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (wantedRef.current) {
      wantedRef.current = false;
      cruiseRef.current = false;
      audio.pause();
      setEnabled(false);
      return;
    }
    // Playback starts inside the tap itself: iPhone Safari refuses audio
    // that starts after an await. The analyser is wired up alongside.
    if (audio.ended) audio.currentTime = 0;
    anchorRef.current = { top: window.scrollY, time: audio.currentTime };
    wantedRef.current = true;
    cruiseRef.current = true;
    const playing = audio.play();
    if (!contextRef.current) {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaElementSource(audio).connect(analyser);
      analyser.connect(context.destination);
      contextRef.current = context;
      analyserRef.current = analyser;
    }
    void contextRef.current.resume();
    try {
      await playing;
      // The page sets off from wherever it is once the sound actually starts.
      anchorRef.current = { top: window.scrollY, time: audio.currentTime };
      setEnabled(true);
    } catch {
      wantedRef.current = false;
      cruiseRef.current = false;
      setEnabled(false);
    }
  };

  const control = (
      <button
        ref={controlRef}
        type="button"
        onClick={() => { void toggle(); }}
        className={`group flex items-center rounded-full font-bold ${
          compact
            ? "relative h-9 gap-2 ps-1 pe-3.5 text-xs"
            : "fixed bottom-5 end-5 z-40 h-12 gap-3 ps-1.5 pe-5 text-sm md:end-8"
        } shadow-[0_10px_30px_-8px_color-mix(in_oklab,var(--color-accent)_60%,transparent)] transition-[background-color,color,border-color,transform] duration-300 hover:scale-[1.04] active:scale-[0.98] ${
          enabled
            ? "border border-accent/60 bg-background/85 text-foreground backdrop-blur-md"
            : "border border-transparent bg-accent text-accent-foreground"
        }`}
      >
        {/* Sonar rings call the eye to the button until the music starts. */}
        {!enabled && (
          <>
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent motion-safe:animate-[music-ping_2.4s_ease-out_infinite]" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent motion-safe:animate-[music-ping_2.4s_ease-out_1.2s_infinite]" />
          </>
        )}
        <span
          aria-hidden="true"
          className={`relative grid shrink-0 place-items-center rounded-full ${compact ? "size-7" : "size-9"} ${enabled ? "bg-accent text-accent-foreground" : "bg-accent-foreground text-accent"}`}
        >
          {enabled ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px fill-current" />}
        </span>
        <span className="relative whitespace-nowrap">{enabled ? ui.pauseMusic : ui.playMusic}</span>
        <span ref={meterRef} aria-hidden="true" className={`relative h-4 items-center gap-0.5 ${enabled ? "flex" : "hidden"}`}>
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-full w-[3px] origin-center scale-y-[0.18] rounded-full bg-accent" />)}
        </span>
        {!enabled && <Music2 aria-hidden="true" className={`relative ${compact ? "size-3.5" : "size-4"}`} />}
      </button>
  );

  return (
    <>
      <audio ref={audioRef} src={musicUrl} crossOrigin="anonymous" preload="metadata" />
      {slot ? createPortal(control, slot) : control}
    </>
  );
}