import { describe, expect, it, vi } from "vitest";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";
import type { ConfigEnv, Rollup, UserConfig } from "vite";
import { cacheVersion, collectPrecache, collectWarm, renderSw, sw } from "../../sw.plugin";
import viteConfig from "../../vite.config";

const publicDir = fileURLToPath(new URL("../../public/", import.meta.url));

const chunk = (fileName: string, code: string, isEntry = false, imports: string[] = []): Rollup.OutputChunk =>
  ({ type: "chunk", fileName, code, isEntry, imports }) as unknown as Rollup.OutputChunk;
const asset = (fileName: string, source: string, originalFileName: string | null = null): Rollup.OutputAsset =>
  ({ type: "asset", fileName, source, originalFileName, names: [], needsCodeReference: false }) as unknown as Rollup.OutputAsset;

function makeBundle(): Rollup.OutputBundle {
  return {
    "index.html": asset("index.html", "<html>оболочка</html>"),
    "assets/index-abc.js": chunk("assets/index-abc.js", "entry()", true, ["assets/shared-x.js"]),
    "assets/shared-x.js": chunk("assets/shared-x.js", "shared()"),
    "assets/game-y.js": chunk("assets/game-y.js", "game()"),
    "assets/index.css": asset("assets/index.css", "body{}"),
    "assets/font.woff2": asset("assets/font.woff2", "FONT"),
    "assets/tapni-icon.webp": asset("assets/tapni-icon.webp", "WEBP", "/repo/src/home/icons/tapni.webp"),
    "assets/ryzhik-hero.webp": asset("assets/ryzhik-hero.webp", "WEBP", "/repo/src/home/ryzhik-hero.webp"),
    "assets/scene.webp": asset("assets/scene.webp", "WEBP", "/repo/src/shared/assets/levels/scene.webp"),
    "audio/voice/v01.mp3": asset("audio/voice/v01.mp3", "MP3"),
  } as unknown as Rollup.OutputBundle;
}

describe("collectPrecache", () => {
  it("берёт оболочку, entry со статическими импортами, CSS, шрифты и иконки игр", () => {
    const urls = collectPrecache(makeBundle(), publicDir).map((f) => f.url);
    for (const url of [
      "./",
      "index.html",
      "manifest.webmanifest",
      "favicon.svg",
      "icon-192.png",
      "icon-512.png",
      "icon-512-maskable.png",
      "apple-touch-icon.png",
      "assets/index-abc.js",
      "assets/shared-x.js",
      "assets/index.css",
      "assets/font.woff2",
      "assets/tapni-icon.webp",
      "assets/ryzhik-hero.webp",
    ]) {
      expect(urls, url).toContain(url);
    }
  });

  it("прекэширует все выпущенные .css оболочки: index-*, base-*, home-*", () => {
    const bundle = makeBundle();
    delete bundle["assets/index.css"];
    bundle["assets/index-Bx1.css"] = asset("assets/index-Bx1.css", "body{}");
    bundle["assets/base-Cx2.css"] = asset("assets/base-Cx2.css", "base{}");
    bundle["assets/home-Dx3.css"] = asset("assets/home-Dx3.css", "home{}");
    const urls = collectPrecache(bundle, publicDir).map((f) => f.url);
    for (const url of ["assets/index-Bx1.css", "assets/base-Cx2.css", "assets/home-Dx3.css"]) {
      expect(urls, url).toContain(url);
    }
    expect(urls.filter((u) => u.endsWith(".css"))).toHaveLength(3);
  });

  it("не берёт audio/, ленивые игры и картинки уровней", () => {
    const urls = collectPrecache(makeBundle(), publicDir).map((f) => f.url);
    expect(urls).not.toContain("audio/voice/v01.mp3");
    expect(urls).not.toContain("assets/game-y.js");
    expect(urls).not.toContain("assets/scene.webp");
    expect(urls.some((u) => u.startsWith("audio/"))).toBe(false);
  });
});

describe("collectWarm", () => {
  it("берёт ленивые чанки входа: игры и общие экраны, без самой оболочки", () => {
    const bundle = makeBundle();
    (bundle["assets/index-abc.js"] as { dynamicImports: string[] }).dynamicImports = ["assets/game-y.js"];
    expect(collectWarm(bundle)).toEqual(["assets/game-y.js"]);
  });

  it("кладёт в прогрев зависимости игры: соседний чанк и его картинку", () => {
    const bundle = makeBundle();
    (bundle["assets/index-abc.js"] as { dynamicImports: string[] }).dynamicImports = ["assets/game-y.js"];
    (bundle["assets/game-y.js"] as { imports: string[] }).imports = ["assets/levelgame-z.js"];
    bundle["assets/levelgame-z.js"] = chunk("assets/levelgame-z.js", 'import pic from "./scene.webp";');
    const warm = collectWarm(bundle);
    expect(warm).toContain("assets/game-y.js");
    expect(warm).toContain("assets/levelgame-z.js");
    expect(warm).toContain("assets/scene.webp");
    expect(warm).not.toContain("assets/index-abc.js");
  });
});

describe("cacheVersion", () => {
  it("детерминирован и не зависит от порядка файлов", () => {
    const files = collectPrecache(makeBundle(), publicDir);
    expect(cacheVersion(files)).toBe(cacheVersion(files));
    expect(cacheVersion([...files].reverse())).toBe(cacheVersion(files));
    expect(cacheVersion(files)).toMatch(/^[0-9a-f]{12}$/);
  });

  it("меняется, когда меняется содержимое файла", () => {
    const a = cacheVersion([{ url: "index.html", content: "<html>1</html>" }]);
    const b = cacheVersion([{ url: "index.html", content: "<html>2</html>" }]);
    expect(a).not.toBe(b);
  });
});

describe("sw plugin", () => {
  const configure = (mode: string): { plugin: ReturnType<typeof sw>; emitFile: ReturnType<typeof vi.fn> } => {
    const plugin = sw();
    (plugin.configResolved as (config: { publicDir: string; mode: string }) => void)({ publicDir, mode });
    return { plugin, emitFile: vi.fn() };
  };
  const generate = (plugin: ReturnType<typeof sw>, emitFile: ReturnType<typeof vi.fn>, bundle: Rollup.OutputBundle): void => {
    (plugin.generateBundle as (this: { emitFile: unknown }, options: unknown, bundle: Rollup.OutputBundle) => void).call(
      { emitFile },
      {},
      bundle,
    );
  };

  it("работает только на сборке (не в dev)", () => {
    expect(sw().apply).toBe("build");
  });

  it("не выпускает sw.js в режиме android", () => {
    const { plugin, emitFile } = configure("android");
    generate(plugin, emitFile, {} as Rollup.OutputBundle);
    expect(emitFile).not.toHaveBeenCalled();
  });

  it("в собранном sw.js у игры есть её зависимости", () => {
    const bundle = makeBundle();
    (bundle["assets/index-abc.js"] as { dynamicImports: string[] }).dynamicImports = ["assets/game-y.js"];
    (bundle["assets/game-y.js"] as { imports: string[] }).imports = ["assets/levelgame-z.js"];
    bundle["assets/levelgame-z.js"] = chunk("assets/levelgame-z.js", 'const pic = "./scene.webp";');
    const { plugin, emitFile } = configure("production");
    generate(plugin, emitFile, bundle);
    const source = (emitFile.mock.calls[0][0] as { source: string }).source;
    const warm = JSON.parse(source.match(/const WARM = (\[.*\]);/)![1]) as string[];
    expect(warm).toEqual(expect.arrayContaining(["assets/game-y.js", "assets/levelgame-z.js", "assets/scene.webp"]));
  });

  it("выпускает sw.js с версией кэша и без audio в prekache", () => {
    const { plugin, emitFile } = configure("production");
    generate(plugin, emitFile, makeBundle());
    expect(emitFile).toHaveBeenCalledTimes(1);
    const emitted = emitFile.mock.calls[0][0] as { type: string; fileName: string; source: string };
    expect(emitted.type).toBe("asset");
    expect(emitted.fileName).toBe("sw.js");
    expect(emitted.source).toContain("ryzhik-igry-shell-");
    expect(emitted.source).toContain("assets/index-abc.js");
    const precache = JSON.parse(emitted.source.match(/const PRECACHE = (\[.*\]);/)![1]) as string[];
    expect(precache).toContain("assets/index-abc.js");
    expect(precache.some((url) => url.startsWith("audio/"))).toBe(false);
    expect(precache).toContain("icon-192.png");
    expect(precache).toContain("icon-512-maskable.png");
    const version = cacheVersion(collectPrecache(makeBundle(), publicDir));
    expect(emitted.source).toContain(JSON.stringify(version));
  });
});

describe("vite config: картинки не инлайнятся", () => {
  const resolve = (mode: string): UserConfig =>
    (viteConfig as (env: ConfigEnv) => UserConfig)({ command: "build", mode, isPreview: false });

  it("web и android собираются с assetsInlineLimit 0: мелкие SVG/WebP остаются файлами, а не data: URL в JS", () => {
    expect(resolve("production").build?.assetsInlineLimit).toBe(0);
    expect(resolve("android").build?.assetsInlineLimit).toBe(0);
  });
});

/** Исполняет сгенерированный sw.js в песочнице с поддельными caches/fetch. */
function runSw(source: string, opts: { online?: boolean; failUrls?: string[] } = {}) {
  const handlers = new Map<string, Array<(event: never) => void>>();
  const stores = new Map<string, Map<string, unknown>>();
  const calls = { fetch: [] as string[], reload: 0, skipWaiting: 0, claim: 0 };
  let online = opts.online ?? true;

  class FakeResponse {
    body: string;
    status: number;
    statusText: string;
    ok: boolean;
    constructor(body = "", init: { status?: number; statusText?: string } = {}) {
      this.body = body;
      this.status = init.status ?? 200;
      this.statusText = init.statusText ?? "";
      this.ok = this.status >= 200 && this.status < 300;
    }
    clone(): FakeResponse {
      return new FakeResponse(this.body, { status: this.status, statusText: this.statusText });
    }
    async json(): Promise<unknown> {
      return JSON.parse(this.body);
    }
  }

  const keyOf = (req: unknown): string => (typeof req === "string" ? req : (req as { url: string }).url);
  const cacheFor = (name: string) => {
    let store = stores.get(name);
    if (!store) {
      store = new Map();
      stores.set(name, store);
    }
    const map = store;
    return {
      put: async (req: unknown, res: unknown): Promise<void> => void map.set(keyOf(req), res),
      match: async (req: unknown): Promise<unknown> => map.get(keyOf(req)),
      keys: async (): Promise<Array<{ url: string }>> => [...map.keys()].map((url) => ({ url })),
      delete: async (req: unknown): Promise<boolean> => map.delete(keyOf(req)),
    };
  };
  const caches = {
    open: async (name: string) => cacheFor(name),
    keys: async (): Promise<string[]> => [...stores.keys()],
    delete: async (name: string): Promise<boolean> => stores.delete(name),
  };
  const fetchMock = async (input: unknown, init?: { cache?: string }): Promise<FakeResponse> => {
    const url = keyOf(input);
    calls.fetch.push(url);
    if (init?.cache === "reload") calls.reload++;
    if (!online || opts.failUrls?.includes(url)) throw new TypeError("Failed to fetch");
    return new FakeResponse(`body:${url}`);
  };
  const self = {
    location: { href: "https://ryzhik.test/app/sw.js", origin: "https://ryzhik.test" },
    registration: { scope: "https://ryzhik.test/app/" },
    addEventListener: (type: string, fn: (event: never) => void): void => {
      const list = handlers.get(type) ?? [];
      list.push(fn);
      handlers.set(type, list);
    },
    skipWaiting: async (): Promise<void> => void calls.skipWaiting++,
    clients: { claim: async (): Promise<void> => void calls.claim++ },
  };
  runInNewContext(source, { self, caches, fetch: fetchMock, Response: FakeResponse, URL, console, setTimeout, clearTimeout });

  const fire = (type: string, event: unknown): void => {
    for (const fn of handlers.get(type) ?? []) (fn as (e: unknown) => void)(event);
  };
  const lifecycle = async (type: string): Promise<void> => {
    let pending: Promise<unknown> | undefined;
    fire(type, { waitUntil: (p: Promise<unknown>): void => void (pending = p) });
    await pending;
  };
  const lifecycleMessage = async (data: unknown): Promise<void> => {
    let pending: Promise<unknown> | undefined;
    fire("message", { data, waitUntil: (p: Promise<unknown>): void => void (pending = p) });
    await pending;
  };
  const fetchEvent = (request: unknown): { handled: boolean; response?: Promise<unknown> } => {
    let pending: Promise<unknown> | undefined;
    fire("fetch", { request, respondWith: (p: Promise<unknown>): void => void (pending = p) });
    return { handled: pending !== undefined, response: pending };
  };
  const request = (url: string, extra: { method?: string; mode?: string; range?: boolean } = {}) => ({
    url,
    method: extra.method ?? "GET",
    mode: extra.mode ?? "cors",
    headers: { has: (name: string): boolean => (extra.range ?? false) && name === "range" },
  });
  const abs = (path: string): string => new URL(path, "https://ryzhik.test/app/").href;

  return {
    calls,
    caches,
    stores,
    abs,
    request,
    fetchEvent,
    install: () => lifecycle("install"),
    activate: () => lifecycle("activate"),
    message: (data: unknown) => lifecycleMessage(data),
    setOnline: (value: boolean): void => void (online = value),
    FakeResponse,
  };
}

const SOURCE = renderSw("testversion", ["./", "index.html", "assets/a.js"]);
const SHELL = "ryzhik-igry-shell-testversion";
const AUDIO = "ryzhik-igry-audio-v1";

describe("sw.js install", () => {
  it.each([{ paths: ["./", "index.html"] }, { paths: ["assets/a.js"] }])("не активирует неполную оболочку: %s", async ({ paths }) => {
    const s = runSw(SOURCE, { failUrls: paths.map(path => new URL(path, "https://ryzhik.test/app/").href) });
    await expect(s.install()).rejects.toThrow("Incomplete shell");
    expect(s.calls.skipWaiting).toBe(0);
  });
  it("кэширует оболочку c cache: reload и переживает отказ одного файла", async () => {
    const s = runSw(SOURCE, { failUrls: ["https://ryzhik.test/app/index.html"] });
    await s.install();
    expect(s.calls.skipWaiting).toBe(1);
    expect(s.calls.reload).toBe(3);
    const shell = s.stores.get(SHELL)!;
    expect(shell.has(s.abs("./"))).toBe(true);
    expect(shell.has(s.abs("assets/a.js"))).toBe(true);
    expect(shell.has(s.abs("index.html"))).toBe(false);
  });
});

describe("sw.js activate", () => {
  it("удаляет устаревшие ryzhik-igry-* кэши, сохраняет текущие и чужие", async () => {
    const s = runSw(SOURCE);
    await s.caches.open("ryzhik-igry-shell-old");
    await s.caches.open(AUDIO);
    await s.caches.open("unrelated-cache");
    await s.activate();
    expect(s.calls.claim).toBe(1);
    // The previous shell stays: a v20 tab may still ask for its hashed files.
    expect([...s.stores.keys()].sort()).toEqual([AUDIO, "ryzhik-igry-assets-v1", "ryzhik-igry-shell-old", "unrelated-cache"].sort());
    await s.activate();
    expect(s.stores.has("ryzhik-igry-shell-old")).toBe(false);
  });

  it("после обновления отдаёт старый хеш из прошлого shell-кэша", async () => {
    const s = runSw(renderSw("newversion", ["./", "index.html", "assets/new.js"]));
    const oldShell = await s.caches.open("ryzhik-igry-shell-v20");
    await oldShell.put(s.abs("assets/labirint-old.js"), new s.FakeResponse("v20 labirint"));
    await oldShell.put(s.abs("assets/home-old.css"), new s.FakeResponse("v20 home css"));
    await s.install();
    await s.activate();
    s.setOnline(false);
    const chunk = s.fetchEvent(s.request(s.abs("assets/labirint-old.js")));
    const css = s.fetchEvent(s.request(s.abs("assets/home-old.css")));
    expect(((await chunk.response) as { body: string }).body).toBe("v20 labirint");
    expect(((await css.response) as { body: string }).body).toBe("v20 home css");
    expect(s.stores.has("ryzhik-igry-shell-v20")).toBe(true);
  });

  it("после прогрева оставляет файлы этого выпуска и прошлого, чужой хеш убирает", async () => {
    const s = runSw(renderSw("testversion", ["./", "index.html", "assets/a.js"], ["assets/game.js", "assets/dep.js", "assets/pic.webp"]));
    await s.install();
    await s.activate();
    const assets = s.stores.get("ryzhik-igry-assets-v1")!;
    expect(assets.has(s.abs("assets/game.js"))).toBe(false);
    await s.message({ type: "warm", opened: [] });
    expect(assets.has(s.abs("assets/game.js"))).toBe(true);
    expect(assets.has(s.abs("assets/dep.js"))).toBe(true);
    expect(assets.has(s.abs("assets/pic.webp"))).toBe(true);
    await assets.set(s.abs("assets/old-hash.js"), new s.FakeResponse("stale"));
    await s.activate();
    expect(assets.has(s.abs("assets/old-hash.js"))).toBe(false);
    expect(assets.has(s.abs("assets/game.js"))).toBe(true);
  });

  it("первая очистка после обновления не забирает файлы открытой старой вкладки", async () => {
    const s = runSw(renderSw("newversion", ["./", "index.html", "assets/new.js"], ["assets/game.js"]));
    const assets = await s.caches.open("ryzhik-igry-assets-v1");
    await assets.put(s.abs("assets/old-game.js"), new s.FakeResponse("old tab"));
    await s.install();
    await s.activate();
    const stored = s.stores.get("ryzhik-igry-assets-v1")!;
    expect(stored.has(s.abs("assets/old-game.js"))).toBe(true);
    await s.message({ type: "warm", opened: [] });
    expect(stored.has(s.abs("assets/old-game.js"))).toBe(true);
    await s.activate();
    expect(stored.has(s.abs("assets/old-game.js"))).toBe(false);
    expect(stored.has(s.abs("assets/game.js"))).toBe(true);
  });

  it("качает игры пачками и на следующем заходе не начинает сначала", async () => {
    const warm = ["assets/g1.js", "assets/g2.js", "assets/g3.js", "assets/g4.js", "assets/g5.js", "assets/g6.js"];
    const s = runSw(renderSw("testversion", ["./", "index.html"], warm));
    await s.install();
    const before = s.calls.fetch.length;
    const pending = s.message({ type: "warm", opened: [] });
    for (let i = 0; i < 8; i++) await Promise.resolve();
    const started = s.calls.fetch.length - before;
    expect(started).toBeGreaterThan(0);
    expect(started).toBeLessThanOrEqual(4);
    await pending;
    expect(s.stores.get("ryzhik-igry-assets-v1")!.has(s.abs("assets/g6.js"))).toBe(true);

    const again = s.calls.fetch.length;
    await s.message({ type: "warm", opened: [] });
    expect(s.calls.fetch.length).toBe(again);
  });

  it("сначала качает уже открытую игру", async () => {
    const warm = ["assets/alpha.js", "assets/beta.js"];
    const s = runSw(
      renderSw("testversion", ["./", "index.html"], warm, {
        games: { alpha: ["assets/alpha.js"], beta: ["assets/beta.js"] },
        shared: [],
      }),
    );
    await s.install();
    const before = s.calls.fetch.length;
    await s.message({ type: "warm", opened: ["beta"] });
    const warmed = s.calls.fetch.slice(before).filter((url) => url.includes("/assets/"));
    expect(warmed[0]).toContain("assets/beta.js");
  });
});

describe("sw.js fetch", () => {
  it("игнорирует не-GET, чужой origin и Range-запросы (iOS audio)", () => {
    const s = runSw(SOURCE);
    expect(s.fetchEvent(s.request(s.abs("assets/a.js"), { method: "POST" })).handled).toBe(false);
    expect(s.fetchEvent(s.request("https://other.test/app/assets/a.js")).handled).toBe(false);
    expect(s.fetchEvent(s.request(s.abs("audio/voice/v01.mp3"), { range: true })).handled).toBe(false);
    expect(s.calls.fetch).toHaveLength(0);
  });

  it("навигация: сеть-first, offline отдаёт кэшированный index.html", async () => {
    const s = runSw(SOURCE);
    await s.install();
    const online = s.fetchEvent(s.request(s.abs("./"), { mode: "navigate" }));
    expect(online.handled).toBe(true);
    expect(((await online.response) as { body: string }).body).toContain("body:");

    s.setOnline(false);
    const offline = s.fetchEvent(s.request(s.abs("./"), { mode: "navigate" }));
    const res = (await offline.response) as { body: string; status: number };
    expect(res.status).toBe(200);
    expect(res.body).toContain(s.abs("index.html"));
  });

  it("навигация offline без кэша отдаёт чистый 503", async () => {
    const s = runSw(SOURCE, { online: false });
    const event = s.fetchEvent(s.request(s.abs("./"), { mode: "navigate" }));
    const res = (await event.response) as { status: number };
    expect(res.status).toBe(503);
  });

  it("assets: cache-first, докэширует новое и переживает offline", async () => {
    const s = runSw(SOURCE);
    const url = s.abs("assets/new.js");
    const first = s.fetchEvent(s.request(url));
    expect(first.handled).toBe(true);
    await first.response;
    expect(s.calls.fetch).toEqual([url]);
    expect(s.stores.get(SHELL)!.has(url)).toBe(true);

    const second = s.fetchEvent(s.request(url));
    await second.response;
    expect(s.calls.fetch).toEqual([url]); // из кэша, без сети

    s.setOnline(false);
    const miss = s.fetchEvent(s.request(s.abs("assets/missing.js")));
    const res = (await miss.response) as { status: number };
    expect(res.status).toBe(503);
  });

  it("audio: cache-first с FIFO на 60 записей", async () => {
    const s = runSw(SOURCE);
    const audioCache = await s.caches.open(AUDIO);
    for (let i = 0; i < 60; i++) await audioCache.put(s.abs(`audio/voice/v${i}.mp3`), new s.FakeResponse(`old${i}`));
    const fresh = s.abs("audio/voice/v99.mp3");
    const event = s.fetchEvent(s.request(fresh));
    expect(event.handled).toBe(true);
    await event.response;
    const keys = (await audioCache.keys()).map((k) => k.url);
    expect(keys).toHaveLength(60);
    expect(keys).not.toContain(s.abs("audio/voice/v0.mp3"));
    expect(keys).toContain(fresh);

    // Повторный запрос — из кэша, без сети.
    const before = s.calls.fetch.length;
    const hit = s.fetchEvent(s.request(fresh));
    await hit.response;
    expect(s.calls.fetch.length).toBe(before);
  });

  it("audio offline без кэша отдаёт 503 без необработанных отказов", async () => {
    const s = runSw(SOURCE, { online: false });
    const event = s.fetchEvent(s.request(s.abs("audio/music/m01.mp3")));
    expect(event.handled).toBe(true);
    const res = (await event.response) as { status: number };
    expect(res.status).toBe(503);
  });

  it("не трогает запросы вне assets/ и audio/", () => {
    const s = runSw(SOURCE);
    expect(s.fetchEvent(s.request(s.abs("other.txt"))).handled).toBe(false);
  });

  it("отдаёт precached favicon.svg, иконки и manifest.webmanifest offline и не ломается при отказе cache.put", async () => {
    const s = runSw(renderSw("testversion", ["./", "index.html", "favicon.svg", "manifest.webmanifest", "icon-192.png", "apple-touch-icon.png"]));
    await s.install();
    s.setOnline(false);
    const fav = (await s.fetchEvent(s.request(s.abs("favicon.svg"))).response) as { status: number; body: string };
    const man = (await s.fetchEvent(s.request(s.abs("manifest.webmanifest"))).response) as { status: number; body: string };
    const icon = (await s.fetchEvent(s.request(s.abs("icon-192.png"))).response) as { status: number; body: string };
    const apple = (await s.fetchEvent(s.request(s.abs("apple-touch-icon.png"))).response) as { status: number; body: string };
    expect(fav.status).toBe(200);
    expect(fav.body).toContain("favicon.svg");
    expect(man.status).toBe(200);
    expect(man.body).toContain("manifest.webmanifest");
    expect(icon.status).toBe(200);
    expect(icon.body).toContain("icon-192.png");
    expect(apple.status).toBe(200);
    expect(apple.body).toContain("apple-touch-icon.png");

    // QuotaExceededError в cache.put не должен превращать успешный сетевой ответ в 503.
    s.setOnline(true);
    const audioCache = await s.caches.open(AUDIO);
    audioCache.put = async () => {
      throw new Error("QuotaExceededError");
    };
    const res = (await s.fetchEvent(s.request(s.abs("audio/voice/v77.mp3"))).response) as { status: number; body: string };
    expect(res.status).toBe(200);
    expect(res.body).toContain("v77.mp3");
  });
});
