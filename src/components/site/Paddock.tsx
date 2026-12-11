import { useEffect, useRef, useState } from "react";
import roundsUrl from "@/assets/between-rounds.jpg";
import nightCoverUrl from "@/assets/night-run-cover.jpg";
import nightUrl from "@/assets/night-run.mp4";
import onboardCoverUrl from "@/assets/onboard-lap-cover.jpg";
import onboardUrl from "@/assets/onboard-lap.mp4";
import filmCoverUrl from "@/assets/paddock-film-cover.jpg";
import filmUrl from "@/assets/paddock-film.mp4";
import talkUrl from "@/assets/paddock-talk.jpg";
import pitlaneUrl from "@/assets/pitlane-night.jpg";
import { Button } from "@/components/ui/button";
import type { FilmKey, ShotKey } from "@/content";
import { useReveals } from "@/hooks/useReveals";
import { useContent } from "@/i18n";

/**
 * The driver's own films and race-day photos. One screen plays whichever
 * film is picked from the list beside it; nothing loads until play is
 * pressed, and a film that scrolls out of view pauses.
 */

const FILMS: Record<FilmKey, { src: string; cover: string; w: number; h: number }> = {
  onboard: { src: onboardUrl, cover: onboardCoverUrl, w: 1024, h: 576 },
  night: { src: nightUrl, cover: nightCoverUrl, w: 1024, h: 464 },
  film: { src: filmUrl, cover: filmCoverUrl, w: 624, h: 300 },
};

/** Picture, grid span, frame shape and focal point of each photo. */
const SHOTS: Record<ShotKey, { src: string; frame: string; focus: string }> = {
  pitlane: {
    src: pitlaneUrl,
    frame: "col-span-2 aspect-[3/2] md:col-span-6",
    focus: "object-center",
  },
  talk: {
    src: talkUrl,
    frame: "aspect-[3/4] md:col-span-3 md:aspect-auto",
    focus: "object-[40%_50%]",
  },
  rounds: {
    src: roundsUrl,
    frame: "aspect-[3/4] md:col-span-3 md:aspect-auto",
    focus: "object-[56%_50%]",
  },
};

export function Paddock() {
  const ref = useReveals<HTMLElement>();
  const { paddock } = useContent();
  const [active, setActive] = useState<FilmKey>("onboard");
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const film = FILMS[active];
  const entry = paddock.films.find((f) => f.key === active) ?? paddock.films[0];

  // A film that leaves the screen stops.
  useEffect(() => {
    const video = videoRef.current;
    if (!playing || !video) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e && !e.isIntersecting && !video.paused) video.pause();
      },
      { threshold: 0.15 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, [playing, active]);

  const pick = (key: FilmKey) => {
    if (key === active) return;
    setActive(key);
    setPlaying(false);
  };

  return (
    <section
      ref={ref}
      id="films"
      aria-labelledby="films-title"
      className="relative bg-background px-4 py-28 sm:px-6 md:px-[6vw] md:py-40"
    >
      <div className="grid gap-6 md:grid-cols-2 md:items-end md:gap-16" data-reveal>
        <div>
          <p className="text-label font-extrabold text-accent">{paddock.eyebrow}</p>
          <h2 id="films-title" className="mt-4 font-display text-display text-foreground">
            {paddock.heading}
          </h2>
        </div>
        <p className="max-w-[30rem] text-body text-foreground/70">{paddock.body}</p>
      </div>

      <div className="mt-12 grid gap-6 md:mt-16 md:grid-cols-12 md:items-start md:gap-8" data-reveal>
        {/* The screen. */}
        <div className="md:col-span-8">
          <div
            className="relative overflow-hidden rounded-[8px] bg-background ring-1 ring-border"
            style={{ aspectRatio: `${film.w} / ${film.h}` }}
          >
            {playing ? (
              <video
                key={active}
                ref={videoRef}
                src={film.src}
                poster={film.cover}
                controls
                autoPlay
                playsInline
                aria-label={entry?.title}
                className="absolute inset-0 size-full object-contain"
              />
            ) : (
              <Button
                variant="ghost"
                type="button"
                onClick={() => setPlaying(true)}
                className="group absolute inset-0 block size-full cursor-pointer rounded-none p-0 whitespace-normal text-start hover:bg-transparent focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
              >
                <img
                  key={active}
                  src={film.cover}
                  alt=""
                  width={film.w}
                  height={film.h}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute inset-0 bg-linear-to-t from-background/75 via-background/15 to-background/25" />
                <span
                  aria-hidden="true"
                  className="brackets pointer-events-none absolute inset-3 text-foreground/50 md:inset-5"
                />
                <span className="absolute top-1/2 left-1/2 grid size-16 -translate-1/2 place-items-center rounded-full bg-primary text-primary-foreground ring-[10px] ring-foreground/10 transition-transform duration-300 group-hover:scale-110 md:size-24">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="ms-1 size-6 md:size-9">
                    <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
                  </svg>
                  <span className="sr-only">
                    {paddock.play}: {entry?.title}
                  </span>
                </span>
                <span className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-4 md:inset-x-8 md:bottom-7">
                  <span className="font-display text-[1.375rem] leading-tight text-foreground md:text-[2.25rem]">
                    {entry?.title}
                  </span>
                  <span dir="ltr" className="font-mono text-label tracking-[0.14em] text-foreground/85">
                    {entry?.length}
                  </span>
                </span>
              </Button>
            )}
          </div>
        </div>

        {/* The list of films. */}
        <ol aria-label={paddock.filmsLabel} className="border-t border-border md:col-span-4">
          {paddock.films.map((f, i) => {
            const on = f.key === active;
            return (
              <li key={f.key} className="border-b border-border">
                <Button
                variant="ghost"
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(f.key)}
                  className={`relative grid h-auto w-full cursor-pointer rounded-none whitespace-normal grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-5 text-start transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent md:py-6 ${
                    on ? "bg-primary/25" : "hover:bg-foreground/5"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-0 start-0 w-[3px] bg-accent transition-transform duration-300 ${on ? "scale-y-100" : "scale-y-0"}`}
                  />
                  <span className="font-mono text-label text-accent">0{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block font-display text-[1.25rem] leading-tight text-foreground md:text-[1.5rem]">
                      {f.title}
                    </span>
                    <span className="mt-1.5 block text-[0.875rem] leading-relaxed text-foreground/65">
                      {f.body}
                    </span>
                  </span>
                  <span dir="ltr" className="font-mono text-label text-muted-foreground">
                    {f.length}
                  </span>
                </Button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Race-day photos. */}
      <ul className="mt-6 grid grid-cols-2 gap-4 md:mt-8 md:grid-cols-12 md:gap-8">
        {paddock.shots.map((shot, i) => {
          const s = SHOTS[shot.key];
          return (
            <li
              key={shot.key}
              data-reveal
              style={{ transitionDelay: `${i * 110}ms` }}
              className={s.frame}
            >
              <figure className="group relative size-full overflow-hidden rounded-[8px] bg-card">
                <img
                  src={s.src}
                  alt={shot.caption}
                  width={1280}
                  height={854}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 size-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.05] ${s.focus}`}
                />
              </figure>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
