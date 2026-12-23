import { defineConfig } from "vite";
import { audioFiles } from "./audio-files.plugin";
import { sw } from "./sw.plugin";

// Production is the GitHub Pages project site /ryzhik-igry/. The dev server
// stays at the root; preview serves the built files, so it needs the same
// base. A future Capacitor build (`--mode android`) uses relative paths.
export default defineConfig(({ command, isPreview, mode }) => ({
  plugins: [audioFiles(), sw()],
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
