A bilingual (Arabic/English) single-page site built with TanStack Start, React,
Tailwind CSS, three.js and Lenis. `npm run build` prerenders it to a static site
in `dist/client`; there is no server code.

- **Generated files.** Do not edit a file whose header says it is automatically
  generated (`src/routeTree.gen.ts`).
- **Secrets.** Do not put secret values in the repo.

## Project rules

- All page copy lives in `src/content.ts` as matching `ar` and `en` objects, read through `useContent()` from `src/i18n.tsx`. Why: the language switch must cover every string, so components hold no literal text.
- Resolve visitor copy through useContent without browser-stored language state; retain the translation catalog separately. Why: saved visitor preferences must not override the currently offered site language.
- Scroll-driven sections subscribe to the single rAF loop in `src/lib/scroll.ts` (`onFrame`) and write styles directly; never put scroll progress in React state or add a second scroll or animation library. Why: the page must not re-render while scrolling.
- Use logical direction classes (`ps-`, `pe-`, `start-`, `end-`, `ltr:`/`rtl:`) in layout, and mirror any horizontal scroll maths on `document.documentElement.dir`. Why: the page flips between right-to-left and left-to-right.
- Media files live in `src/assets/` and are imported directly (`import filmUrl from "@/assets/opening-film.mp4"`), so the build fingerprints and bundles them; keep each file under GitHub's 100 MB limit. Why: the site is self-contained and deploys from the repository alone.

- Keep race-day films and photos in the Paddock section, with one on-demand video player that pauses off screen. Why: avoids simultaneous downloads and competing audio.
- Render creator credentials as a bilingual content-driven section after the journey, not as text embedded in a screenshot. Why: keeps the supplied information readable in both languages.
- Keep the opening film silent: the visitor's soundtrack is the only audio before the Paddock films, which play their own sound on demand. Why: the visitor chooses one audio source at a time, so the opening never competes with the music.
- Keep a single visitor-started soundtrack across sections and sample its Web Audio analyser in the shared onFrame loop; pause for audible films and hidden tabs, and disable beat motion for reduced motion. Why: music remains continuous without competing audio, scroll jumps, or React frame updates.
- Advance soundtrack-driven page scrolling through the shared Lenis loop only while audio plays; stop at the bottom or manual input, and respect reduced motion. Why: automatic travel stays smooth without fighting visitor navigation.
- The soundtrack-driven scroll pauses at reading stops (`src/lib/music-stops.ts`) and still reaches the bottom as the song ends: pinned sections declare theirs in `data-music-stops` (empty for none), every other section gets one per screenful. Why: visitors can read each card, stage and section while the music plays.
- Animate the hero car and its hand-over, and run Lenis smooth scrolling (with sync touch), even when the visitor prefers reduced motion. Why: the site owner wants every visitor to see the same drive, and on iPhone the car only moves smoothly when Lenis drives the scroll.
- Draw opening smoke at half resolution in the shared frame loop, deriving its wind and clearing from scroll progress; start the silent film when the veil begins opening. Why: smoke and film share one reveal without extra animation loops or hidden playback.
