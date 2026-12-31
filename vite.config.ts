import { defineConfig, type Plugin } from "vite";
import { audioFiles } from "./audio-files.plugin";
import { sw } from "./sw.plugin";

/** Precache the home fox and the Cyrillic faces the first screen actually paints. */
function criticalPreload(): Plugin {
  let base = "/";
  return {
    name: "ryzhik-critical-preload",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      base = config.base;
    },
    generateBundle(_options, bundle) {
      const html = bundle["index.html"];
      if (!html || html.type !== "asset") return;
      const href = (file: string): string => `${base.endsWith("/") ? base : `${base}/`}${file}`;
      const links: string[] = [];
      for (const item of Object.values(bundle)) {
        if (item.type !== "asset") continue;
        const name = item.fileName;
        if (/(comfortaa-cyrillic-700|nunito-cyrillic-(400|700|800)).*\.woff2$/.test(name)) {
          links.push(`<link rel="preload" href="${href(name)}" as="font" type="font/woff2" crossorigin>`);
        }
        if (/(^|\/)ryzhik-hero-[^/]+\.webp$/.test(name)) {
          links.push(`<link rel="preload" href="${href(name)}" as="image" type="image/webp">`);
        }
      }
      if (!links.length) return;
      const source = String(html.source);
      if (source.includes('rel="preload"')) return;
      html.source = source.replace("  </head>", `    ${links.join("\n    ")}\n  </head>`);
    },
  };
}

// Production is the GitHub Pages project site /ryzhik-igry/. The dev server
// stays at the root; preview serves the built files, so it needs the same
// base. A future Capacitor build (`--mode android`) uses relative paths.
export default defineConfig(({ command, isPreview, mode }) => ({
  plugins: [audioFiles(), criticalPreload(), sw()],
  base: mode === "android" ? "./" : command === "build" || isPreview ? "/ryzhik-igry/" : "/",
  build: {
    // The default 4 KB limit inlines 13 scene SVGs and 6 small art WebPs as
    // data: URLs into the zima/art chunks (~70 KB of JS). As hashed files they
    // are cached by the service worker and preloaded like the other pictures.
    assetsInlineLimit: 0,
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
}));
