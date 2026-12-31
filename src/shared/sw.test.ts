/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerSw, shouldRegisterSw, type SwEnv } from "./sw";

const prod = (over: Partial<SwEnv> = {}): SwEnv => ({
  prod: true,
  base: "/ryzhik-igry/",
  location: { protocol: "https:", hostname: "pavellahutsin.github.io" },
  sw: { register: vi.fn(() => Promise.resolve({})) },
  native: false,
  ...over,
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as unknown as { Capacitor?: unknown }).Capacitor;
});

describe("shouldRegisterSw", () => {
  it("регистрирует только в production-сборке", () => {
    expect(shouldRegisterSw(prod())).toBe(true);
    expect(shouldRegisterSw(prod({ prod: false }))).toBe(false);
    // В vitest import.meta.env.PROD === false — без параметров тоже отказ.
    expect(shouldRegisterSw()).toBe(false);
  });

  it("отказывает при относительной базе ./ (Capacitor) и требует базу от /", () => {
    expect(shouldRegisterSw(prod({ base: "./" }))).toBe(false);
    expect(shouldRegisterSw(prod({ base: "ryzhik-igry/" }))).toBe(false);
    expect(shouldRegisterSw(prod({ base: "/" }))).toBe(true);
  });

  it("отказывает внутри Capacitor-оболочки", () => {
    expect(shouldRegisterSw(prod({ native: true }))).toBe(false);
    (window as unknown as { Capacitor: unknown }).Capacitor = { isNativePlatform: () => true };
    const env = prod();
    delete env.native;
    expect(shouldRegisterSw(env)).toBe(false);
  });

  it("отказывает на file:, capacitor: и ionic:", () => {
    for (const protocol of ["file:", "capacitor:", "ionic:"]) {
      expect(shouldRegisterSw(prod({ location: { protocol, hostname: "pavellahutsin.github.io" } }))).toBe(false);
    }
    expect(shouldRegisterSw(prod({ location: { protocol: "http:", hostname: "example.org" } }))).toBe(true);
  });

  it("отказывает на localhost и петлевых адресах", () => {
    for (const hostname of ["localhost", "127.0.0.1", "[::1]", "::1"]) {
      expect(shouldRegisterSw(prod({ location: { protocol: "https:", hostname } }))).toBe(false);
    }
  });

  it("отказывает без navigator.serviceWorker", () => {
    expect(shouldRegisterSw(prod({ sw: null }))).toBe(false);
    // В jsdom navigator.serviceWorker нет — без переопределения тоже отказ.
    const env = prod();
    delete env.sw;
    expect(shouldRegisterSw(env)).toBe(false);
  });
});

describe("registerSw", () => {
  const readyState = (value: DocumentReadyState): void => {
    vi.spyOn(document, "readyState", "get").mockReturnValue(value);
  };

  it("ждёт window load, если документ ещё грузится", () => {
    readyState("loading");
    const env = prod();
    registerSw(env);
    expect(env.sw!.register).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("load"));
    expect(env.sw!.register).toHaveBeenCalledTimes(1);
    expect(env.sw!.register).toHaveBeenCalledWith("/ryzhik-igry/sw.js", { scope: "/ryzhik-igry/" });
  });

  it("регистрирует сразу, когда документ уже загружен", () => {
    readyState("complete");
    const env = prod();
    registerSw(env);
    expect(env.sw!.register).toHaveBeenCalledTimes(1);
  });

  it("слушатель load одноразовый", () => {
    readyState("loading");
    const env = prod();
    registerSw(env);
    window.dispatchEvent(new Event("load"));
    window.dispatchEvent(new Event("load"));
    expect(env.sw!.register).toHaveBeenCalledTimes(1);
  });

  it("не бросает при отказе регистрации (offline, браузер без поддержки)", async () => {
    readyState("complete");
    const env = prod({ sw: { register: vi.fn(() => Promise.reject(new Error("no sw"))) } });
    expect(() => registerSw(env)).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();
    expect(env.sw!.register).toHaveBeenCalledTimes(1);
  });

  it("не бросает даже при синхронной ошибке register", () => {
    readyState("complete");
    const env = prod({
      sw: {
        register: vi.fn(() => {
          throw new Error("bad url");
        }),
      },
    });
    expect(() => registerSw(env)).not.toThrow();
  });

  it("ничего не делает, когда guards запрещают регистрацию", () => {
    readyState("complete");
    const env = prod({ prod: false });
    registerSw(env);
    window.dispatchEvent(new Event("load"));
    expect(env.sw!.register).not.toHaveBeenCalled();
  });

  it("после обновления перезагружает уже открытую страницу, на первом визите — нет", () => {
    readyState("complete");
    const listeners: Array<() => void> = [];
    const reload = vi.fn();
    const first = prod({
      reload,
      sw: {
        register: vi.fn(() => Promise.resolve({})),
        controller: null,
        addEventListener: (_type, fn) => listeners.push(fn),
      },
    });
    registerSw(first);
    listeners[0]!();
    expect(reload).not.toHaveBeenCalled();

    const later: Array<() => void> = [];
    const updated = prod({
      reload,
      sw: {
        register: vi.fn(() => Promise.resolve({})),
        controller: {},
        addEventListener: (_type, fn) => later.push(fn),
      },
    });
    registerSw(updated);
    later[0]!();
    later[0]!();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("не перезагружает страницу посреди игры и ждёт возвращения в домик", () => {
    readyState("complete");
    window.location.hash = "#/domik/";
    const listeners: Array<() => void> = [];
    const reload = vi.fn();
    registerSw(
      prod({
        reload,
        location: { protocol: "https:", hostname: "pavellahutsin.github.io", hash: "#/domik/" },
        sw: {
          register: vi.fn(() => Promise.resolve({})),
          controller: {},
          addEventListener: (_type, fn) => listeners.push(fn),
        },
      }),
    );
    listeners[0]!();
    expect(reload).not.toHaveBeenCalled();
    window.location.hash = "#/";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(reload).toHaveBeenCalledTimes(1);
    window.location.hash = "";
  });
});
