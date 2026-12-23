/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const DEFAULTS = {
  magnet: true,
  magnetLocked: false,
  brushSize: 16,
  music: true,
  sounds: true,
  voice: true,
  analytics: false,
  fillOnly: false,
  lullabyMinutes: 20,
};

/** Each saveSettings call hangs until the test resolves it by hand. */
const h = vi.hoisted(() => {
  const saves: Array<(value: unknown) => void> = [];
  const saveSettings = vi.fn(
    () =>
      new Promise((resolve) => {
        saves.push(resolve);
      }),
  );
  return { saves, saveSettings };
});

vi.mock("../storage", () => ({
  store: {
    settings: vi.fn(async () => ({ ...DEFAULTS })),
    saveSettings: h.saveSettings,
  },
}));
vi.mock("../sound", () => ({
  sound: { configure: vi.fn(), stop: vi.fn(), unlock: vi.fn(), play: vi.fn() },
}));

let renderSound: (typeof import("./sound"))["renderSound"];
let root: HTMLElement;
let cleanup: (() => void) | null = null;

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** The first row is «Музыка»; paint() rebuilds rows, so always re-query. */
function musicRow(): HTMLElement {
  const row = root.querySelector<HTMLElement>(".switch-row");
  expect(row).toBeTruthy();
  return row!;
}

async function mountSound(): Promise<void> {
  cleanup = renderSound(root);
  await flush();
}

beforeEach(async () => {
  vi.resetModules();
  h.saves.length = 0;
  h.saveSettings.mockClear();
  document.body.replaceChildren();
  root = document.createElement("div");
  document.body.append(root);
  ({ renderSound } = await import("./sound"));
});

afterEach(() => {
  cleanup?.();
  cleanup = null;
  vi.restoreAllMocks();
});

describe("sound toggles while a save is in flight", () => {
  it("a slow stale save does not revert a newer toggle", async () => {
    await mountSound();
    expect(musicRow().getAttribute("aria-checked")).toBe("true");

    musicRow().click();
    await flush();
    expect(musicRow().getAttribute("aria-checked")).toBe("false");
    expect(h.saveSettings).toHaveBeenLastCalledWith({ music: false });

    musicRow().click();
    await flush();
    expect(musicRow().getAttribute("aria-checked")).toBe("true");
    expect(h.saveSettings).toHaveBeenLastCalledWith({ music: true });
    expect(h.saves.length).toBe(2);

    // The first (slow) save lands after the second tap, carrying stale state.
    h.saves[0]({ ...DEFAULTS, music: false });
    await flush();
    expect(musicRow().getAttribute("aria-checked")).toBe("true");
    expect(musicRow().textContent).toContain("ВКЛ");

    // The newer save confirms the newer state.
    h.saves[1]({ ...DEFAULTS, music: true });
    await flush();
    expect(musicRow().getAttribute("aria-checked")).toBe("true");
  });

  it("a second quick tap inverts the optimistic state, not the stale saved one", async () => {
    await mountSound();
    musicRow().click();
    await flush();
    musicRow().click();
    await flush();
    expect(h.saveSettings.mock.calls).toEqual([[{ music: false }], [{ music: true }]]);
  });

  it("applies the saved settings when no newer tap happened", async () => {
    await mountSound();
    musicRow().click();
    await flush();
    h.saves[0]({ ...DEFAULTS, music: false });
    await flush();
    expect(musicRow().getAttribute("aria-checked")).toBe("false");
    expect(musicRow().textContent).toContain("ВЫКЛ");
  });

  it("a save landing after unmount paints nothing", async () => {
    await mountSound();
    musicRow().click();
    await flush();
    const before = root.innerHTML;
    cleanup!();
    cleanup = null;
    h.saves[0]({ ...DEFAULTS, music: false });
    await flush();
    expect(root.innerHTML).toBe(before);
  });
});
