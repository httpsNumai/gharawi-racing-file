import { useState, type MouseEvent } from "react";
import { useContent } from "@/i18n";
import { scrollToHash } from "@/lib/scroll";

function go(e: MouseEvent<HTMLAnchorElement>, then?: () => void) {
  const hash = e.currentTarget.getAttribute("href");
  if (!hash?.startsWith("#")) return;
  e.preventDefault();
  then?.();
  scrollToHash(hash);
}

function Wordmark({ className = "" }: { className?: string }) {
  const { brand } = useContent();
  return (
    <span className={`font-display leading-none ${className}`}>
      {brand.first}
      <span className="text-primary">.</span>
      {brand.rest}
    </span>
  );
}

export function Header() {
  const { brand, nav, ui } = useContent();
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 text-foreground">
      <div className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-6 sm:pt-5 md:px-[3vw]">
        <a href="#top" onClick={(e) => go(e)} aria-label={`${brand.fullName} — ${ui.backToTop}`}>
          <Wordmark className="text-[1.5rem] ltr:text-[1.125rem]" />
        </a>
        <nav aria-label={ui.primaryNav} className="hidden items-center gap-7 lg:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => go(e)}
              className="text-label font-bold text-foreground/75 transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
          <a
            href="#contact"
            onClick={(e) => go(e)}
            className="rounded-[4px] bg-foreground px-4 py-2.5 text-label font-extrabold text-background transition-colors hover:bg-accent"
          >
            {ui.cta}
          </a>
        </nav>
        <div className="flex items-center gap-4 lg:hidden">
          {/* Below the desktop layout the music control sits here, beside the
              menu, instead of floating over the text (see Soundtrack). */}
          <div data-music-slot className="flex" />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu"
            className="text-label font-bold"
          >
            {open ? ui.close : ui.menu}
          </button>
        </div>
      </div>
      <div
        id="menu"
        inert={!open}
        className={`fixed inset-0 -z-10 flex flex-col justify-center gap-6 bg-background/95 px-6 transition-[opacity,visibility] lg:hidden ${open ? "visible opacity-100 backdrop-blur-xl" : "pointer-events-none invisible opacity-0"}`}
      >
        {[...nav, { label: ui.contactNav, href: "#contact" }].map((item, i) => (
          <a
            key={item.href}
            href={item.href}
            onClick={(e) => go(e, () => setOpen(false))}
            className="flex items-baseline gap-4 font-display text-[2rem] ltr:text-[1.375rem]"
          >
            <span className="font-mono text-label text-accent">0{i + 1}</span>
            {item.label}
          </a>
        ))}
      </div>
    </header>
  );
}

export function Footer() {
  const { brand, ui } = useContent();
  return (
    <footer className="bg-background">
      <div aria-hidden="true" className="checker h-4 opacity-70" />
      <div className="flex flex-col gap-4 px-4 py-8 text-label font-bold text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between md:px-[6vw]">
        <span className="flex items-center gap-3 text-foreground/85">
          <Wordmark className="text-[1.25rem] ltr:text-[1rem]" />
          <span>· {brand.tagline}</span>
        </span>
        <span>
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> · {brand.fullName}
        </span>
        <a href="#top" onClick={(e) => go(e)} className="hover:text-foreground">
          {ui.footerTop}
        </a>
      </div>
    </footer>
  );
}
