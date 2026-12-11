# محمد غروي — Driver profile

A bilingual (Arabic / English) single-page site for Saudi racing driver Mohammed Ali Gharawi:
a scroll-driven opening film with a 3D Dodge Challenger, the driver's story, race-day films
and photos, and the 2027 sponsorship offer.

Built with TanStack Start, React, Tailwind CSS, three.js and Lenis.

## Develop

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm install
npm run dev
```

The site runs at http://localhost:8080. The dev server also listens on your local network, so you
can open it on a phone on the same Wi-Fi at `http://<your-computer's-IP>:8080`.

## Build and deploy

```sh
npm run build
```

This renders the page to a static site in `dist/client/`. Upload that folder to any static host:
GitHub Pages, Netlify, Vercel, Cloudflare Pages, or a plain web server. No server code runs in
production.

To try the built site locally, serve the folder with any static file server, for example
`npx serve dist/client`.

## Project layout

- `src/content.ts`: all page text, in Arabic and English
- `src/components/site/`: the page sections (`Hero`, `HeroCar` and `carScene` for the 3D car, …)
- `src/lib/scroll.ts`: the single animation loop and smooth scrolling
- `src/assets/`: images, films, music and the 3D car model

## Other commands

- `npm test`: run the tests
- `npm run lint`: check the code style

## Credits

3D car model: "(FREE) Dodge Challenger SRT" by SDC PERFORMANCE, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with a modified livery.
