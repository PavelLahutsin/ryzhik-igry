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
function walkWarm(bundle: Rollup.OutputBundle, roots: string[], skip: Set<string> = new Set()): string[] {
  const warm = new Set<string>();
  const queue = [...roots];
  const seen = new Set<string>(skip);
  while (queue.length) {
    const name = queue.pop()!;
    if (seen.has(name)) continue;
    seen.add(name);
    const item = bundle[name] ?? bundle[`assets/${name.replace(/^\.\//, "")}`];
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

function entryChunk(bundle: Rollup.OutputBundle): Rollup.OutputChunk | null {
  for (const item of Object.values(bundle)) if (item.type === "chunk" && item.isEntry) return item;
  return null;
}

/** Game id → the lazy chunk the menu opens. Parsed from the built entry. */
export function gameChunkMap(bundle: Rollup.OutputBundle): Record<string, string> {
  const entry = entryChunk(bundle);
  const map: Record<string, string> = {};
  if (!entry) return map;
  for (const match of entry.code.matchAll(/id:"([^"]+)"[\s\S]{0,500}?import\("\.\/([^"]+\.js)"\)/g)) {
    map[match[1]!] = `assets/${match[2]!}`;
  }
  return map;
}

export type WarmGroups = { games: Record<string, string[]>; shared: string[] };

/** Each game keeps its own files, so prefetch can start with games already opened. */
export function collectWarmGroups(bundle: Rollup.OutputBundle): WarmGroups {
  const games: Record<string, string[]> = {};
  const claimed = new Set<string>();
  const entry = entryChunk(bundle);
  // Game chunks import the shell. Following that edge would pull every other game in.
  const skip = new Set(entry ? [entry.fileName] : []);
  for (const [id, chunk] of Object.entries(gameChunkMap(bundle))) {
    games[id] = walkWarm(bundle, [chunk], skip);
    for (const file of games[id]!) claimed.add(file);
  }
  const gameChunks = new Set(Object.values(gameChunkMap(bundle)));
  const sharedRoots = (entry?.dynamicImports ?? []).filter((dep) => !gameChunks.has(dep) && !gameChunks.has(`assets/${dep.replace(/^\.\//, "")}`));
  const shared = walkWarm(bundle, sharedRoots, skip).filter((file) => !claimed.has(file));
  return { games, shared };
}

export function collectWarm(bundle: Rollup.OutputBundle): string[] {
  const groups = collectWarmGroups(bundle);
  const warm = new Set<string>(groups.shared);
  for (const files of Object.values(groups.games)) for (const file of files) warm.add(file);
  // Keep the full lazy graph too: a picture named only from the shell still
  // has to be there when a game opens offline.
  const entry = entryChunk(bundle);
  for (const file of walkWarm(bundle, entry?.dynamicImports ?? [])) warm.add(file);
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
export function renderSw(version: string, precache: string[], warm: string[] = [], groups: WarmGroups = { games: {}, shared: warm }): string {
  return `/* Generated by sw.plugin.ts — do not edit. */
const CACHE_VERSION = ${JSON.stringify(version)};
const SHELL_CACHE = "ryzhik-igry-shell-" + CACHE_VERSION;
const ASSET_CACHE = "ryzhik-igry-assets-v1";
const AUDIO_CACHE = "ryzhik-igry-audio-v1";
const AUDIO_MAX = 60;
const PRECACHE = ${JSON.stringify(precache)};
const WARM = ${JSON.stringify(warm)};
const WARM_GAMES = ${JSON.stringify(groups.games)};
const WARM_SHARED = ${JSON.stringify(groups.shared)};
const WARM_BATCH = 4;
const SCOPE = (self.registration && self.registration.scope) || self.location.href;
const abs = (path) => new URL(path, SCOPE).href;
const BASE_PATH = new URL("./", self.location.href).pathname;

const offline = () => new Response("", { status: 503, statusText: "Offline" });

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  const assets = await caches.open(ASSET_CACHE);
  // One missing optional file must not fail the whole install.
  const saved = new Set();
  await Promise.allSettled(
    PRECACHE.map(async (path) => {
      const url = abs(path);
      const res = await fetch(url, { cache: "reload" });
      if (!res.ok) return;
      await cache.put(url, res.clone());
      saved.add(path);
      // Hashed files stay in a cache that survives the next release, so an
      // open tab can still finish loading its old chunks after skipWaiting.
      if (path.startsWith("assets/")) await assets.put(url, res);
    }),
  );
  const missingCode = PRECACHE.some(path =>
    (path.endsWith(".js") || path.endsWith(".css")) && !saved.has(path));
  if ((!saved.has("./") && !saved.has("index.html")) || missingCode) {
    throw new Error("Incomplete shell");
  }
}

const ASSET_INDEX = "ryzhik-igry-asset-index";

function hashedKeep() {
  return [...PRECACHE, ...WARM].filter((path) => path.startsWith("assets/"));
}

let warmPaused = false;
let warming = false;

function warmOrder(opened) {
  const seen = new Set();
  const list = [];
  const add = (path) => {
    if (!path || seen.has(path)) return;
    seen.add(path);
    list.push(path);
  };
  for (const id of opened || []) for (const path of WARM_GAMES[id] || []) add(path);
  for (const id of Object.keys(WARM_GAMES)) for (const path of WARM_GAMES[id] || []) add(path);
  for (const path of WARM_SHARED) add(path);
  for (const path of WARM) add(path);
  return list;
}

async function warmGames(opened) {
  if (warming) return;
  warming = true;
  warmPaused = false;
  const assets = await caches.open(ASSET_CACHE);
  const queue = warmOrder(opened);
  try {
    for (let i = 0; i < queue.length; i += WARM_BATCH) {
      if (warmPaused) return;
      const batch = queue.slice(i, i + WARM_BATCH);
      await Promise.allSettled(batch.map(async (path) => {
        if (warmPaused) return;
        const url = abs(path);
        if (await assets.match(url)) return;
        const res = await fetch(url, { priority: "low" });
        if (res.ok) await assets.put(url, res);
      }));
      if (i + WARM_BATCH < queue.length) await new Promise((resolve) => setTimeout(resolve, 280));
    }
  } finally {
    warming = false;
  }
}

/**
 * Keep this release and the previous one, so an open tab can finish loading.
 * The first cleanup of a new worker has no index yet: files already in the
 * cache are the previous release, and they stay until the next launch.
 */
async function readAssetIndex(assets) {
  try {
    const stored = await assets.match(abs(ASSET_INDEX));
    if (!stored) return null;
    const data = await stored.json();
    if (Array.isArray(data)) return { version: "", current: data, previous: [] };
    if (data && Array.isArray(data.current)) {
      return {
        version: typeof data.version === "string" ? data.version : "",
        current: data.current,
        previous: Array.isArray(data.previous) ? data.previous : [],
      };
    }
  } catch {}
  return null;
}

async function pruneAssets(dropPrevious) {
  const assets = await caches.open(ASSET_CACHE);
  const indexUrl = abs(ASSET_INDEX);
  const current = hashedKeep();
  const stored = await readAssetIndex(assets);
  let previous = [];
  if (!stored || stored.version !== CACHE_VERSION) {
    // No index from this release: whatever is already cached belongs to the
    // tab that is still open, or to the release before this one.
    previous = (await assets.keys()).map((request) => request.url).filter((url) => url !== indexUrl);
  } else if (!dropPrevious) {
    previous = stored.previous.map((path) => (path.startsWith("http") ? path : abs(path)));
  }
  const keep = new Set([...current.map((path) => abs(path)), ...previous]);
  for (const request of await assets.keys()) {
    if (request.url === indexUrl) continue;
    if (!keep.has(request.url)) await assets.delete(request);
  }
  const previousPaths = dropPrevious ? [] : previous.map((url) => url.startsWith("http") ? url : abs(url));
  await assets.put(
    indexUrl,
    new Response(JSON.stringify({ version: CACHE_VERSION, current, previous: previousPaths }), {
      headers: { "content-type": "application/json" },
    }),
  );
}

async function removeStale(dropOldShells) {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => {
        if (!name.startsWith("ryzhik-igry-") || name === SHELL_CACHE || name === AUDIO_CACHE || name === ASSET_CACHE) return false;
        // A v20 tab has no reload on update. Its hashed files live only in the
        // previous shell cache, and GitHub Pages no longer serves those hashes.
        if (!dropOldShells && name.startsWith("ryzhik-igry-shell-")) return false;
        return true;
      })
      .map((name) => caches.delete(name)),
  );
}

async function navigation(request) {
  try {
    const response = await fetch(request);
    if (response.status < 500) return response;
    const cache = await caches.open(SHELL_CACHE);
    return (await cache.match(abs("index.html"))) || (await cache.match(abs("./"))) || response;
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
  const current = await shell.match(request);
  if (current) return current;
  // Old hashed URLs from a tab that has not reloaded yet.
  for (const name of await caches.keys()) {
    if (!name.startsWith("ryzhik-igry-shell-") || name === SHELL_CACHE) continue;
    const hit = await (await caches.open(name)).match(request);
    if (hit) return hit;
  }
  return undefined;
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
  // Do not download games here: the page asks only after the home screen is idle.
  event.waitUntil(
    caches
      .open(ASSET_CACHE)
      .then((assets) => readAssetIndex(assets))
      .then((stored) => {
        const settled = Boolean(stored && stored.version === CACHE_VERSION);
        // First activation after an update keeps the previous shell cache.
        // The next launch of this version may drop it.
        return removeStale(settled).then(() => self.clients.claim()).then(() => pruneAssets(settled));
      }),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "warm-pause") {
    warmPaused = true;
    return;
  }
  if (data.type === "warm") event.waitUntil(warmGames(data.opened || []).then(() => pruneAssets(false)));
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
    // A game file the child just requested must not share the network with prefetch.
    const warmPath = url.pathname.startsWith(BASE_PATH) ? url.pathname.slice(BASE_PATH.length) : "";
    if (WARM.includes(warmPath)) warmPaused = true;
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
      this.emitFile({ type: "asset", fileName: "sw.js", source: renderSw(version, files.map((f) => f.url), collectWarm(bundle), collectWarmGroups(bundle)) });
    },
  };
}
