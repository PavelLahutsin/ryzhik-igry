/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navigate } from "./router";

/**
 * Every lazy screen is a controllable chunk: the test decides when the
 * import resolves or rejects, so route races are deterministic.
 */
const ctl = vi.hoisted(() => {
  function screen(name: string) {
    let resolve!: () => void;
    let reject!: (reason: unknown) => void;
    const gate = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    const cleanup = vi.fn();
    const mount = vi.fn((root: HTMLElement) => {
      const node = document.createElement("div");
      node.dataset.screen = name;
      root.append(node);
      return cleanup;
    });
    return { gate, resolve, reject, cleanup, mount, failOnce: false };
  }
  const state = {
    menu: screen("menu"),
    albums: screen("albums"),
    sound: screen("sound"),
    drawings: screen("drawings"),
    parent: screen("parent"),
    gate: screen("gate"),
    reset(): void {
      state.menu = screen("menu");
      state.albums = screen("albums");
      state.sound = screen("sound");
      state.drawings = screen("drawings");
      state.parent = screen("parent");
      state.gate = screen("gate");
    },
  };
  return state;
});

/** doMock + resetModules: every test gets fresh factories and fresh spies. */
function mockModules(): void {
  vi.doMock("./style.css?inline", () => ({ default: "" }));
  vi.doMock("../../shared/style", () => ({ useStyles: vi.fn() }));
  vi.doMock("./platform", () => ({}));
  vi.doMock("./sound", () => ({
    sound: { configure: vi.fn(), unlock: vi.fn(), play: vi.fn(), stop: vi.fn() },
    bindSoundLifecycle: vi.fn(),
    unbindSoundLifecycle: vi.fn(),
  }));
  vi.doMock("./storage", () => ({
    store: { settings: vi.fn(async () => ({ magnet: true })) },
  }));
  vi.doMock("./screens/menu", () => ({ renderMenu: ctl.menu.mount }));
  vi.doMock("./screens/albums", async () => {
    await ctl.albums.gate;
    return {
      get renderAlbums() {
        // Simulates a chunk that fails to load once and succeeds on retry.
        if (ctl.albums.failOnce) {
          ctl.albums.failOnce = false;
          throw new Error("chunk load failed");
        }
        return ctl.albums.mount;
      },
    };
  });
  vi.doMock("./screens/sound", async () => {
    await ctl.sound.gate;
    return { renderSound: ctl.sound.mount };
  });
  vi.doMock("./screens/drawings", async () => {
    await ctl.drawings.gate;
    return { renderDrawings: ctl.drawings.mount, renderExport: ctl.drawings.mount };
  });
  vi.doMock("./screens/parent", async () => {
    await ctl.parent.gate;
    return { renderParent: ctl.parent.mount };
  });
  vi.doMock("./screens/gate", async () => {
    await ctl.gate.gate;
    return { renderGate: ctl.gate.mount };
  });
}

let mount: (typeof import("./index"))["mount"];
let gateState: typeof import("./screens/gate-state");
let root: HTMLElement;
let unmount: (() => void) | null = null;

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function start(): void {
  unmount = mount(root);
}

beforeEach(async () => {
  vi.resetModules();
  ctl.reset();
  mockModules();
  window.history.replaceState(null, "", "#/raskraska/menu");
  document.body.replaceChildren();
  delete document.body.dataset.route;
  root = document.createElement("div");
  document.body.append(root);
  gateState = await import("./screens/gate-state");
  gateState.lockParent();
  mount = (await import("./index")).mount;
});

afterEach(() => {
  unmount?.();
  unmount = null;
  vi.restoreAllMocks();
});

describe("lazy screen loading", () => {
  it("mounts the menu synchronously and marks the route", () => {
    start();
    expect(document.body.dataset.route).toBe("menu");
    expect(ctl.menu.mount).toHaveBeenCalledTimes(1);
    expect(root.querySelector("[data-screen='menu']")).toBeTruthy();
  });

  it("marks the route at once and mounts the lazy screen when its chunk arrives", async () => {
    start();
    navigate("/sound", { replace: true });
    expect(document.body.dataset.route).toBe("sound");
    expect(ctl.sound.mount).not.toHaveBeenCalled();
    expect(root.children.length).toBe(0);
    ctl.sound.resolve();
    await flush();
    expect(ctl.sound.mount).toHaveBeenCalledTimes(1);
    expect(ctl.sound.mount).toHaveBeenCalledWith(root);
    expect(root.querySelector("[data-screen='sound']")).toBeTruthy();
  });

  it("runs the mounted screen's cleanup when the route changes", async () => {
    start();
    navigate("/sound", { replace: true });
    ctl.sound.resolve();
    await flush();
    navigate("/menu", { replace: true });
    expect(ctl.sound.cleanup).toHaveBeenCalledTimes(1);
    expect(root.querySelector("[data-screen='sound']")).toBeNull();
    expect(root.querySelector("[data-screen='menu']")).toBeTruthy();
  });

  it("drops a late chunk when a newer route already won the race", async () => {
    start();
    navigate("/albums", { replace: true });
    navigate("/sound", { replace: true });
    ctl.sound.resolve();
    await flush();
    expect(ctl.sound.mount).toHaveBeenCalledTimes(1);
    // The albums chunk lands after the sound screen is already on screen.
    ctl.albums.resolve();
    await flush();
    expect(ctl.albums.mount).not.toHaveBeenCalled();
    expect(ctl.albums.cleanup).not.toHaveBeenCalled();
    expect(root.querySelectorAll("[data-screen]").length).toBe(1);
    expect(root.querySelector("[data-screen='sound']")).toBeTruthy();
    expect(document.body.dataset.route).toBe("sound");
  });

  it("discards a chunk that arrives after unmount and never touches root", async () => {
    start();
    navigate("/sound", { replace: true });
    unmount!();
    unmount = null;
    ctl.sound.resolve();
    await flush();
    expect(ctl.sound.mount).not.toHaveBeenCalled();
    expect(root.children.length).toBe(0);
  });
});

describe("chunk load failure", () => {
  it("shows the retry and menu fallback, and retry mounts the screen", async () => {
    ctl.albums.failOnce = true;
    start();
    navigate("/albums", { replace: true });
    ctl.albums.resolve();
    await flush();
    expect(root.textContent).toContain("Не получилось загрузить. Попробуй ещё раз.");
    const buttons = [...root.querySelectorAll("button")];
    expect(buttons.map((btn) => btn.textContent)).toEqual(["Попробовать ещё раз", "В меню"]);
    buttons[0].click();
    await flush();
    expect(ctl.albums.mount).toHaveBeenCalledTimes(1);
    expect(root.querySelector("[data-screen='albums']")).toBeTruthy();
    expect(root.textContent).not.toContain("Не получилось");
  });

  it("the fallback «В меню» button returns to the menu", async () => {
    ctl.albums.failOnce = true;
    start();
    navigate("/albums", { replace: true });
    ctl.albums.resolve();
    await flush();
    const menuBtn = [...root.querySelectorAll("button")].find((btn) => btn.textContent === "В меню")!;
    menuBtn.click();
    await flush();
    expect(document.body.dataset.route).toBe("menu");
    expect(ctl.menu.mount).toHaveBeenCalled();
  });

  it("renders no fallback when the rejection lands after unmount", async () => {
    start();
    navigate("/drawings", { replace: true });
    unmount!();
    unmount = null;
    ctl.drawings.reject(new Error("offline"));
    await flush();
    expect(root.children.length).toBe(0);
    expect(root.textContent).toBe("");
  });

  it("renders no fallback for a route superseded before its chunk rejected", async () => {
    start();
    navigate("/drawings", { replace: true });
    navigate("/sound", { replace: true });
    ctl.drawings.reject(new Error("offline"));
    ctl.sound.resolve();
    await flush();
    expect(root.textContent).not.toContain("Не получилось");
    expect(ctl.sound.mount).toHaveBeenCalledTimes(1);
    expect(document.body.dataset.route).toBe("sound");
  });
});

describe("parent gate redirects", () => {
  it.each(["parent", "save", "share"] as const)(
    "redirects locked /%s to /gate/%s synchronously",
    (name) => {
      start();
      navigate(`/${name}`, { replace: true });
      expect(window.location.hash).toBe(`#/raskraska/gate/${name}`);
      expect(document.body.dataset.route).toBe("gate");
      expect(ctl.parent.mount).not.toHaveBeenCalled();
      expect(ctl.drawings.mount).not.toHaveBeenCalled();
    },
  );

  it("mounts the parent screen once gate-state is unlocked", async () => {
    start();
    gateState.unlockParent();
    navigate("/parent", { replace: true });
    expect(document.body.dataset.route).toBe("parent");
    expect(window.location.hash).toBe("#/raskraska/parent");
    ctl.parent.resolve();
    await flush();
    expect(ctl.parent.mount).toHaveBeenCalledTimes(1);
  });

  it.each(["save", "share"] as const)("mounts /%s after unlock", async (name) => {
    start();
    gateState.unlockParent();
    navigate(`/${name}`, { replace: true });
    expect(document.body.dataset.route).toBe(name);
    ctl.drawings.resolve();
    await flush();
    expect(ctl.drawings.mount).toHaveBeenCalledTimes(1);
  });

  it("re-locks when gate-state says so", () => {
    start();
    gateState.unlockParent();
    gateState.lockParent();
    navigate("/parent", { replace: true });
    expect(window.location.hash).toBe("#/raskraska/gate/parent");
    expect(ctl.parent.mount).not.toHaveBeenCalled();
  });
});
