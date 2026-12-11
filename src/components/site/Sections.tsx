import { useEffect, useState } from "react";
import portraitUrl from "@/assets/driver-balaclava.jpg";
import { useContent } from "@/i18n";
import { useReveals } from "@/hooks/useReveals";

const eyebrow = "text-label font-extrabold text-accent";
const display = "mt-4 font-display text-display text-foreground";
const pad = "px-4 sm:px-6 md:px-[6vw]";

/** Instagram reach over the last 90 days. */
export function Reach() {
  const ref = useReveals<HTMLElement>();
  const { reach } = useContent();
  const max = Math.max(...reach.mix.map((m) => m.thousands));
  return (
    <section
      ref={ref}
      id="reach"
      aria-labelledby="reach-title"
      className={`relative bg-secondary py-28 md:py-40 ${pad}`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between" data-reveal>
        <div>
          <p className={eyebrow}>{reach.eyebrow}</p>
          <h2 id="reach-title" className={display}>
            {reach.heading}
          </h2>
        </div>
        <p className="text-label font-bold text-muted-foreground">{reach.note}</p>
      </div>

      <dl className="mt-14 grid gap-10 md:mt-20 md:grid-cols-3 md:gap-8">
        {reach.stats.map((s, i) => (
          <div
            key={s.label}
            data-reveal
            style={{ transitionDelay: `${i * 110}ms` }}
            className="border-t-2 border-foreground/80 pt-5"
          >
            <dt className="text-body text-foreground/75">{s.label}</dt>
            <dd>
              <span className="mt-2 block font-num text-[clamp(3.25rem,6.4vw,6.5rem)] leading-none text-foreground tabular-nums">
                {s.value}
              </span>
              <span className="mt-3 block text-label font-bold text-accent">{s.growth}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-16 grid gap-12 md:mt-24 md:grid-cols-2 md:gap-16" data-reveal>
        <ul className="border-t border-border">
          {reach.accounts.map((a) => (
            <li key={a.name} className="flex items-baseline gap-6 border-b border-border py-4">
              <span className="w-28 shrink-0 text-[1.125rem] font-extrabold text-foreground">
                {a.name}
              </span>
              <span className="text-body text-foreground/75">{a.detail}</span>
            </li>
          ))}
        </ul>
        <div>
          <p className="text-label font-bold text-muted-foreground">{reach.mixLabel}</p>
          <ul className="mt-4 space-y-3">
            {reach.mix.map((m) => (
              <li
                key={m.name}
                className="grid grid-cols-[5rem_minmax(0,1fr)_5rem] items-center gap-4"
              >
                <span className="text-body text-foreground/75">{m.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-foreground/10">
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${Math.max(2, (m.thousands / max) * 100)}%` }}
                  />
                </span>
                <span className="font-num text-[1.375rem] leading-none text-foreground">
                  {m.value}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Four reasons, on the blue of the deck, between two kerbs. */
export function Why() {
  const ref = useReveals<HTMLElement>();
  const { why } = useContent();
  return (
    <section
      ref={ref}
      aria-labelledby="why-title"
      className="relative bg-primary text-primary-foreground"
    >
      <div aria-hidden="true" className="kerb h-3" />
      <div className={`py-24 md:py-32 ${pad}`}>
        <div data-reveal>
          <p className="text-label font-extrabold text-primary-foreground/80">{why.eyebrow}</p>
          <h2 id="why-title" className="mt-4 font-display text-display">
            {why.heading}
          </h2>
        </div>
        <ol className="mt-12 md:mt-16">
          {why.items.map((item, i) => (
            <li
              key={item}
              data-reveal
              style={{ transitionDelay: `${i * 90}ms` }}
              className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-4 border-t border-primary-foreground/35 py-5 md:grid-cols-[7rem_minmax(0,1fr)] md:py-7"
            >
              <span className="font-num text-[2.5rem] leading-none md:text-[4rem]">0{i + 1}</span>
              <span className="text-[1.25rem] leading-snug font-extrabold md:text-[2rem]">
                {item}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div aria-hidden="true" className="kerb h-3" />
    </section>
  );
}

/** The 2027 calendar. Each card carries its rounds as a set of rings. */
export function Season() {
  const ref = useReveals<HTMLElement>();
  const { season } = useContent();
  return (
    <section
      ref={ref}
      id="season"
      aria-labelledby="season-title"
      className={`relative bg-background py-28 md:py-40 ${pad}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between" data-reveal>
        <div>
          <p className={eyebrow}>{season.eyebrow}</p>
          <h2 id="season-title" className={display}>
            {season.heading}
          </h2>
          <p className="mt-4 max-w-[34rem] text-body text-foreground/70">{season.lead}</p>
        </div>
        <p className="max-w-[26rem] text-label leading-relaxed text-muted-foreground">
          {season.note}
        </p>
      </div>

      <ol className="mt-14 grid gap-4 md:mt-20 md:grid-cols-6 md:gap-5">
        {season.events.map((e, i) => (
          <li
            key={e.name}
            data-reveal
            style={{ transitionDelay: `${i * 90}ms` }}
            className={`group carbon relative flex flex-col overflow-hidden rounded-[8px] p-6 ring-1 transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 md:p-8 ${i < 3 ? "md:col-span-2" : "md:col-span-3"} ${
              e.badge
                ? "bg-primary ring-2 ring-accent hover:shadow-[0_30px_80px_-30px_color-mix(in_oklab,var(--accent)_65%,transparent)]"
                : "bg-primary/80 ring-primary hover:bg-primary hover:ring-accent/60"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 200 200"
              className="absolute -top-10 -end-10 size-48 text-primary-foreground/20 transition-transform duration-[1.2s] group-hover:rotate-45"
            >
              {Array.from({ length: e.rounds }, (_, k) => (
                <ellipse
                  key={k}
                  cx="100"
                  cy="100"
                  rx={40 + k * 18}
                  ry={18 + k * 8}
                  fill="none"
                  stroke="currentColor"
                  transform={`rotate(${-20 + k * 14} 100 100)`}
                />
              ))}
              <circle cx="100" cy="100" r="9" fill="currentColor" />
            </svg>

            {e.badge && (
              <span className="mb-5 self-start rounded-[3px] bg-accent px-2 py-1 text-[0.6875rem] font-extrabold text-accent-foreground">
                {e.badge}
              </span>
            )}
            <h3 className="font-display text-[1.75rem] leading-tight text-foreground">{e.name}</h3>
            <p className="mt-2 text-body text-primary-foreground/85">{e.place}</p>
            <p className="mt-8 flex items-baseline gap-2 border-t border-primary-foreground/30 pt-6">
              <span className="font-num text-[3.5rem] leading-none text-foreground">
                {e.rounds}
              </span>
              <span className="text-label font-bold text-primary-foreground/80">{e.unit}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The ask: one sponsor, one full season. */
export function Partner() {
  const ref = useReveals<HTMLElement>();
  const { partner } = useContent();
  return (
    <section
      ref={ref}
      id="partner"
      aria-labelledby="partner-title"
      className={`relative bg-secondary py-28 md:py-40 ${pad}`}
    >
      <div className="grid gap-10 md:grid-cols-2 md:items-end md:gap-16" data-reveal>
        <div>
          <p className={eyebrow}>{partner.eyebrow}</p>
          <h2 id="partner-title" className={display}>
            {partner.heading}
          </h2>
        </div>
        <div>
          <p className="text-label font-bold text-muted-foreground">{partner.askLabel}</p>
          <p className="mt-1 font-num text-[clamp(4rem,9vw,9rem)] leading-none text-foreground tabular-nums">
            {partner.ask}
          </p>
          <p className="mt-2 text-body text-foreground/80">{partner.askUnit}</p>
          <p className="mt-1 text-label text-muted-foreground">{partner.note}</p>
        </div>
      </div>

      <div className="mt-14 grid gap-5 md:mt-20 md:grid-cols-2">
        {partner.budgets.map((b, i) => (
          <div
            key={b.name}
            data-reveal
            style={{ transitionDelay: `${i * 110}ms` }}
            className="carbon rounded-[8px] bg-background/60 p-6 ring-1 ring-border md:p-8"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-[1.25rem] font-extrabold text-foreground">{b.name}</h3>
              <span className="font-num text-[2.5rem] leading-none text-accent tabular-nums">
                {b.total}
              </span>
            </div>
            <dl className="mt-6 border-t border-foreground/60">
              {b.lines.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-baseline justify-between gap-4 border-b border-border py-3.5"
                >
                  <dt className="text-body text-foreground/80">{k}</dt>
                  <dd className="font-mono text-body text-foreground tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <ul className="mt-14 grid gap-8 border-t border-border pt-8 md:grid-cols-3" data-reveal>
        {partner.benefits.map((b) => (
          <li key={b.name}>
            <p className="text-label font-extrabold text-accent">{b.name}</p>
            <p className="mt-2 text-body text-foreground/80">{b.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function useCountdown(target: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (now === null) return null;
  const s = Math.floor(Math.max(0, new Date(target).getTime() - now) / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

/** Contact, with the countdown to the season beside it. */
export function Contact() {
  const ref = useReveals<HTMLElement>();
  const { contact, ui } = useContent();
  const t = useCountdown(contact.seasonStart);
  const values = [t?.d, t?.h, t?.m, t?.s];
  const units = ui.units.map((label, i): [string, number | undefined] => [label, values[i]]);

  return (
    <section
      ref={ref}
      id="contact"
      aria-labelledby="contact-title"
      className={`relative overflow-hidden bg-background pt-24 pb-28 md:pt-32 md:pb-40 ${pad}`}
    >
      {/* Headlights coming up over the bottom edge — the opening, bookended. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[62vw] left-1/2 size-[90vw] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_50%_30%,color-mix(in_oklab,var(--primary)_55%,transparent),color-mix(in_oklab,var(--primary)_8%,transparent)_55%,transparent_70%)]"
      />

      <div className="relative grid gap-12 md:grid-cols-2 md:gap-16">
        <div data-reveal>
          <p className={eyebrow}>{contact.eyebrow}</p>
          <h2 id="contact-title" className="mt-4 font-display text-mega text-foreground">
            {contact.headingA}
            <br />
            <span className="text-primary">{contact.headingB}</span>
          </h2>
          <p className="mt-6 max-w-[30rem] text-body text-foreground/75">{contact.body}</p>

          <div className="mt-10">
            <p className="text-label font-bold text-muted-foreground">{contact.countdownLabel}</p>
            <div className="mt-3 flex gap-2 md:gap-3" role="timer" dir="ltr">
              {units.map(([label, v]) => (
                <div
                  key={label}
                  className="brackets min-w-[4.25rem] px-3 py-3 text-center text-foreground/25 md:min-w-[5.5rem]"
                >
                  <span className="block font-mono text-[1.5rem] text-foreground tabular-nums md:text-[2.25rem]">
                    {v === undefined ? "--" : String(v).padStart(2, "0")}
                  </span>
                  <span className="mt-1 block text-[0.6875rem] font-bold text-muted-foreground">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="self-end" data-reveal>
          <div className="relative mb-8 aspect-[16/10] overflow-hidden rounded-[8px] bg-primary">
            <img
              src={portraitUrl}
              alt={contact.portraitAlt}
              width={1138}
              height={1390}
              loading="lazy"
              decoding="async"
              className="size-full object-cover object-[50%_22%] mix-blend-multiply contrast-[1.15] grayscale"
            />
          </div>
          <dl className="border-t border-foreground/60">
            {contact.lines.map((l) => (
              <div
                key={l.name}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-border py-5"
              >
                <dt className="text-[1.125rem] font-extrabold text-foreground">{l.name}</dt>
                <dd
                  dir="ltr"
                  className="min-w-0 text-[1.0625rem] break-words text-foreground/85 md:text-[1.25rem] rtl:text-right"
                >
                  {l.href ? (
                    <a
                      href={l.href}
                      className="underline-offset-4 transition-colors hover:text-accent hover:underline"
                      {...(l.href.startsWith("http")
                        ? { target: "_blank", rel: "noreferrer" }
                        : {})}
                    >
                      {l.value}
                    </a>
                  ) : (
                    l.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
