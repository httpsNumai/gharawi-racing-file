import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

/**
 * A static site: `npm run build` renders the page to plain HTML in
 * dist/client, which any static host (GitHub Pages, Netlify, Vercel, a plain
 * web server) can serve as it is. There are no server functions, so no
 * server runs in production.
 */
export default defineConfig({
  server: {
    // Reachable from a phone on the same Wi-Fi for testing.
    host: true,
    port: 8080,
  },
  // The 3D car model ships as a file, like the images and films.
  assetsInclude: ["**/*.glb"],
  // Resolves the `@/` imports from tsconfig.json.
  resolve: { tsconfigPaths: true },
  plugins: [
    tanstackStart({
      prerender: { enabled: true, crawlLinks: true },
    }),
    viteReact(),
    tailwindcss(),
  ],
});
