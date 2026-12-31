import type { Plugin, Rollup } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Offline shell: emits dist/sw.js on production web builds only.
 * The 21 MB public/audio directory is never precached — recordings are
 * cached at runtime, one by one, as the child actually hears them.
 */

export type PrecacheFile = { url: string; content: string | Uint8Array };

const ICON_SOURCE = /(^|\/)src\/home\/icons\/[^/]+\.webp$/;
const HERO_SOURCE = /(^|\/)src\/home\/ryzhik-hero\.webp$/;

/** Shell files to precache, relative to the app base. Audio is excluded. */
export function collectPrecache(bundle: Rollup.OutputBundle, publicDir: string): PrecacheFile[] {
  const files = new Map<string, string | Uint8Array>();
  const add = (url: string, content: string | Uint8Array): void => {
    if (url.startsWith("audio/") || files.has(url)) return;
    files.set(url, content);
  };

  // The entry chunk and everything it statically imports (shared shell chunks).
  const seen = new Set<string>();
  const walk = (name: string): void => {
    if (seen.has(name)) return;
    seen.add(name);
    const item = bundle[name];
    if (!item || item.type !== "chunk") return;
    add(item.fileName, item.code);
    for (const dep of item.imports) walk(dep);
  };
  for (const item of Object.values(bundle)) if (item.type === "chunk" && item.isEntry) walk(item.fileName);

  for (const item of Object.values(bundle)) {
    if (item.type !== "asset") continue;
    const origin = item.originalFileName ?? "";
    const isIcon = ICON_SOURCE.test(origin);
    const isHero = HERO_SOURCE.test(origin);
    if (item.fileName.endsWith(".css") || item.fileName.endsWith(".woff2") || isIcon || isHero) add(item.fileName, item.source);
  }

  const html = bundle["index.html"];
  if (!html || html.type !== "asset") throw new Error("sw.plugin: нет index.html в сборке");
  add("index.html", html.source);
  add("manifest.webmanifest", readFileSync(resolve(publicDir, "manifest.webmanifest")));
  add("favicon.svg", readFileSync(resolve(publicDir, "favicon.svg")));
  for (const icon of ["icon-192.png", "icon-512.png", "icon-512-maskable.png", "apple-touch-icon.png"]) {
    add(icon, readFileSync(resolve(publicDir, icon)));
  }

  const list: PrecacheFile[] = [{ url: "./", content: html.source }];
  for (const [url, content] of [...files.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) list.push({ url, content });
  return list;
}

type ChunkMeta = {
  viteMetadata?: { importedCss?: Iterable<string>; importedAssets?: Iterable<string> };
};

const ASSET_IN_TEXT = /(?:^|["'`(=\s])((?:\.\/)?assets\/[A-Za-z0-9._-]+\.[A-Za-z0-9]+)/g;

function rememberAsset(bundle: Rollup.OutputBundle, warm: Set<string>, url: string): void {
  const file = url.replace(/^\.\//, "");
  if (!file.startsWith("assets/") || file.startsWith("assets/audio/")) return;
  if (bundle[file]) warm.add(file);
}

function rememberTextAssets(bundle: Rollup.OutputBundle, warm: Set<string>, text: string): void {
  for (const match of text.matchAll(ASSET_IN_TEXT)) rememberAsset(bundle, warm, match[1]!);
  // Vite also emits bare hashed names next to the chunk, without the assets/ folder.
  for (const match of text.matchAll(/["']\.\/([A-Za-z0-9._-]+\.(?:webp|png|svg|css|woff2|jpg|jpeg))["']/g)) {
    rememberAsset(bundle, warm, `assets/${match[1]}`);
  }
}

/**
 * Lazy screens the home shell opens later, plus every static import, nested
 * lazy chunk, stylesheet and picture those screens need. Caching only the
 * entry chunk left a game unable to open offline on the first visit.
 */
export function collectWarm(bundle: Rollup.OutputBundle): string[] {
  const warm = new Set<string>();
  const queue: string[] = [];
  const seen = new Set<string>();
  for (const item of Object.values(bundle)) {
    if (item.type !== "chunk" || !item.isEntry) continue;
    for (const dep of item.dynamicImports ?? []) queue.push(dep);
  }
  while (queue.length) {
    const name = queue.pop()!;
    if (seen.has(name)) continue;
    seen.add(name);
    const item = bundle[name];
    if (!item) continue;
    if (item.type === "chunk") {
      warm.add(item.fileName);
      rememberTextAssets(bundle, warm, item.code);
      const meta = (item as ChunkMeta).viteMetadata;
      for (const css of meta?.importedCss ?? []) rememberAsset(bundle, warm, css);
      for (const asset of meta?.importedAssets ?? []) rememberAsset(bundle, warm, asset);
      for (const dep of item.imports ?? []) queue.push(dep);
      for (const dep of item.dynamicImports ?? []) queue.push(dep);
    } else if (item.type === "asset") {
      warm.add(item.fileName);
      const source = typeof item.source === "string" ? item.source : "";
      if (item.fileName.endsWith(".css") && source) rememberTextAssets(bundle, warm, source);
    }
  }
  return [...warm].sort();
}

/** Deterministic short hash of the precached names and contents. */
export function cacheVersion(files: PrecacheFile[]): string {
  const hash = createHash("sha256");
  for (const file of [...files].sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0))) {
    hash.update(file.url);
    hash.update("\0");
    hash.update(typeof file.content === "string" ? Buffer.from(file.content, "utf8") : file.content);
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 12);
}

/** The worker itself: plain classic script, no imports, no dependencies. */
export function renderSw(version: string, precache: string[], warm: string[] = []): string {
  return `/* Generated by sw.plugin.ts — do not edit. */
const CACHE_VERSION = ${JSON.stringify(version)};
const SHELL_CACHE = "ryzhik-igry-shell-" + CACHE_VERSION;
const ASSET_CACHE = "ryzhik-igry-assets-v1";
const AUDIO_CACHE = "ryzhik-igry-audio-v1";
const AUDIO_MAX = 60;
const PRECACHE = ${JSON.stringify(precache)};
const WARM = ${JSON.stringify(warm)};
const SCOPE = (self.registration && self.registration.scope) || self.location.href;
const abs = (path) => new URL(path, SCOPE).href;
const BASE_PATH = new URL("./", self.location.href).pathname;

const offline = () => new Response("", { status: 503, statusText: "Offline" });

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  const assets = await caches.open(ASSET_CACHE);
  // One missing optional file must not fail the whole install.
  await Promise.allSettled(
    PRECACHE.map(async (path) => {
      const url = abs(path);
      const res = await fetch(url, { cache: "reload" });
      if (!res.ok) return;
      await cache.put(url, res.clone());
      // Hashed files stay in a cache that survives the next release, so an
      // open tab can still finish loading its old chunks after skipWaiting.
      if (path.startsWith("assets/")) await assets.put(url, res);
    }),
  );
}

const ASSET_INDEX = "ryzhik-igry-asset-index";

function hashedKeep() {
  return [...PRECACHE, ...WARM].filter((path) => path.startsWith("assets/"));
}

async function warmGames() {
  const assets = await caches.open(ASSET_CACHE);
  await Promise.allSettled(
    WARM.map(async (path) => {
      const url = abs(path);
      if (await assets.match(url)) return;
      const res = await fetch(url);
      if (res.ok) await assets.put(url, res);
    }),
  );
}

/** Keep this release and the previous one, so an open tab can finish loading. */
async function pruneAssets() {
  const assets = await caches.open(ASSET_CACHE);
  const indexUrl = abs(ASSET_INDEX);
  let previous = [];
  try {
    const stored = await assets.match(indexUrl);
    if (stored) previous = await stored.json();
  } catch {}
  if (!Array.isArray(previous)) previous = [];
  const current = hashedKeep();
  const keep = new Set([...current, ...previous].map((path) => abs(path)));
  for (const request of await assets.keys()) {
    if (request.url === indexUrl) continue;
    if (!keep.has(request.url)) await assets.delete(request);
  }
  await assets.put(indexUrl, new Response(JSON.stringify(current), { headers: { "content-type": "application/json" } }));
}

async function removeStale() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith("ryzhik-igry-") && name !== SHELL_CACHE && name !== AUDIO_CACHE && name !== ASSET_CACHE)
      .map((name) => caches.delete(name)),
  );
}

async function navigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(SHELL_CACHE);
    return (await cache.match(abs("index.html"))) || (await cache.match(abs("./"))) || offline();
  }
}

async function matchAsset(request) {
  const assets = await caches.open(ASSET_CACHE);
  const hashed = await assets.match(request);
  if (hashed) return hashed;
  const shell = await caches.open(SHELL_CACHE);
  return shell.match(request);
}

async function cacheFirst(request) {
  const hit = await matchAsset(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res.status === 200) {
      try {
        const assets = await caches.open(ASSET_CACHE);
        await assets.put(request, res.clone());
        const shell = await caches.open(SHELL_CACHE);
        await shell.put(request, res.clone());
      } catch {}
    }
    return res;
  } catch {
    return offline();
  }
}

async function audioFirst(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res.status === 200) {
      try {
        await cache.put(request, res.clone());
        const keys = await cache.keys();
        for (const key of keys.slice(0, Math.max(0, keys.length - AUDIO_MAX))) await cache.delete(key);
      } catch {}
    }
    return res;
  } catch {
    return offline();
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(removeStale().then(() => self.clients.claim()).then(() => warmGames()).then(() => pruneAssets()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // iOS Safari streams <audio> with Range requests — let the browser do it.
  if (request.headers.has("range")) return;
  if (request.mode === "navigate") {
    event.respondWith(navigation(request));
    return;
  }
  if (
    url.pathname.startsWith(BASE_PATH + "assets/") ||
    url.pathname === BASE_PATH + "favicon.svg" ||
    url.pathname === BASE_PATH + "manifest.webmanifest" ||
    url.pathname === BASE_PATH + "icon-192.png" ||
    url.pathname === BASE_PATH + "icon-512.png" ||
    url.pathname === BASE_PATH + "icon-512-maskable.png" ||
    url.pathname === BASE_PATH + "apple-touch-icon.png"
  ) {
    event.respondWith(cacheFirst(request));
  } else if (url.pathname.startsWith(BASE_PATH + "audio/")) {
    event.respondWith(audioFirst(request));
  }
});
`;
}

export function sw(): Plugin {
  let publicDir = "";
  let enabled = false;
  return {
    name: "ryzhik-offline-sw",
    apply: "build",
    // After vite:build-html, so index.html is already in the bundle.
    enforce: "post",
    configResolved(config) {
      publicDir = config.publicDir;
      // Capacitor builds ship files inside the app bundle — no worker there.
      enabled = config.mode !== "android";
    },
    generateBundle(_options, bundle) {
      if (!enabled) return;
      const files = collectPrecache(bundle, publicDir);
      const version = cacheVersion(files);
      this.emitFile({ type: "asset", fileName: "sw.js", source: renderSw(version, files.map((f) => f.url), collectWarm(bundle)) });
    },
  };
}
