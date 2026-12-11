import portraitUrl from "@/assets/gharawi-saudi-flag.jpg";
import { useContent } from "@/i18n";
import { useReveals } from "@/hooks/useReveals";

export function Credentials() {
  const { credentials } = useContent();
  const ref = useReveals<HTMLElement>();
  return (
    <section ref={ref} id="credentials" aria-labelledby="credentials-title" className="bg-secondary px-4 py-24 sm:px-6 md:px-[6vw] md:py-36">
      <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div data-reveal>
          <p className="text-label font-extrabold text-accent">{credentials.eyebrow}</p>
          <h2 id="credentials-title" className="mt-4 font-display text-display text-foreground">{credentials.heading}</h2>
          <dl className="mt-10 border-t border-foreground/60">
            {credentials.items.map((item) => (
              <div key={item.label} className="grid gap-2 border-b border-border py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] sm:gap-5">
                <dt className="text-body font-extrabold text-foreground">{item.label}</dt>
                <dd className="text-body text-foreground/70">{item.body}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 border-s-4 border-accent bg-accent/10 px-6 py-6">
            <h3 className="font-display text-[1.75rem] text-accent">{credentials.statementTitle}</h3>
            <p className="mt-3 text-body leading-relaxed text-foreground/80">{credentials.statement}</p>
          </div>
        </div>
        <figure data-reveal className="relative border-b-[12px] border-e-[12px] border-accent">
          <img src={portraitUrl} alt={credentials.portraitAlt} width={671} height={680} loading="lazy" className="block h-auto w-full" />
        </figure>
      </div>
    </section>
  );
}