/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, DRAWING_LIMIT, type Drawing } from "./storage";

type Store = (typeof import("./storage"))["store"];
let store: Store;

/** Fresh module per test: write lanes and the gallery migration are module state. */
beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  store = (await import("./storage")).store;
});

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function drawing(id: string, overrides: Partial<Drawing> = {}): Drawing {
  return {
    id,
    pictureId: `pic_${id}`,
    albumId: null,
    title: `Рисунок ${id}`,
    image: "data:image/png;base64,AAAA",
    createdAt: 1000,
    ...overrides,
  };
}

describe("settings", () => {
  it("has safe defaults, including fillOnly off", async () => {
    expect(DEFAULT_SETTINGS).toEqual({
      magnet: true,
      magnetLocked: false,
      brushSize: 16,
      music: true,
      sounds: true,
      voice: true,
      analytics: false,
      fillOnly: false,
      lullabyMinutes: 20,
    });
    expect(await store.settings()).toEqual(DEFAULT_SETTINGS);
  });

  it("merges a partial saved object with the defaults", async () => {
    localStorage.setItem("ryzhik:settings", JSON.stringify({ brushSize: 26, fillOnly: true }));
    const settings = await store.settings();
    expect(settings.brushSize).toBe(26);
    expect(settings.fillOnly).toBe(true);
    expect(settings.magnet).toBe(DEFAULT_SETTINGS.magnet);
    expect(settings.music).toBe(DEFAULT_SETTINGS.music);
    expect(settings.lullabyMinutes).toBe(DEFAULT_SETTINGS.lullabyMinutes);
  });

  it("recovers to defaults from corrupt JSON and non-object values", async () => {
    for (const raw of ["{oops", "42", '"текст"', "true", "[1,2,3]", "null"]) {
      localStorage.setItem("ryzhik:settings", raw);
      expect(await store.settings()).toEqual(DEFAULT_SETTINGS);
    }
  });

  it("does not throw when setItem hits QuotaExceededError", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    const next = await store.saveSettings({ magnet: false });
    expect(next.magnet).toBe(false);
    expect(next.brushSize).toBe(DEFAULT_SETTINGS.brushSize);
    // Nothing was persisted, but the read path still works.
    expect((await store.settings()).magnet).toBe(true);
    expect(() => store.saveDraftSync("p1", "data:image/png;base64,AAAA")).not.toThrow();
    await expect(store.savePictureState("p1", { ratio: 0.5 })).resolves.toBeTruthy();
    await expect(store.awardStar()).resolves.toBeTruthy();
  });

  it("serializes concurrent patches without losing either key", async () => {
    const [a, b] = await Promise.all([
      store.saveSettings({ magnet: false }),
      store.saveSettings({ brushSize: 26 }),
    ]);
    expect(a.magnet).toBe(false);
    expect(b.brushSize).toBe(26);
    const final = await store.settings();
    expect(final.magnet).toBe(false);
    expect(final.brushSize).toBe(26);
    expect(JSON.parse(localStorage.getItem("ryzhik:settings")!)).toMatchObject({
      magnet: false,
      brushSize: 26,
    });
  });

  it("roundtrips fillOnly across a module reload", async () => {
    await store.saveSettings({ fillOnly: true });
    expect((await store.settings()).fillOnly).toBe(true);
    vi.resetModules();
    store = (await import("./storage")).store;
    expect((await store.settings()).fillOnly).toBe(true);
    expect(DEFAULT_SETTINGS.fillOnly).toBe(false);
    await store.saveSettings({ fillOnly: false });
    expect(JSON.parse(localStorage.getItem("ryzhik:settings")!).fillOnly).toBe(false);
    expect((await store.settings()).fillOnly).toBe(false);
  });
});

describe("progress", () => {
  it("starts empty and recovers from corrupt stars and pictures", async () => {
    expect(await store.progress()).toEqual({ stars: 0, pictures: {} });
    const cases: Array<[string, { stars: number; pictures: unknown }]> = [
      ["{bad", { stars: 0, pictures: {} }],
      ["[]", { stars: 0, pictures: {} }],
      ['{"stars":"много","pictures":{"p1":{"ratio":0.5,"status":"done","updatedAt":5}}}',
        { stars: 0, pictures: { p1: { ratio: 0.5, status: "done", updatedAt: 5 } } }],
      ['{"stars":3,"pictures":[1,2]}', { stars: 3, pictures: {} }],
      ['{"stars":3,"pictures":"x"}', { stars: 3, pictures: {} }],
      ['{"stars":null}', { stars: 0, pictures: {} }],
    ];
    for (const [raw, expected] of cases) {
      localStorage.setItem("ryzhik:progress", raw);
      expect(await store.progress()).toEqual(expected);
    }
  });

  it("saves and reads picture state, keeping untouched fields", async () => {
    expect(await store.pictureState("p1")).toBeNull();
    await store.savePictureState("p1", { ratio: 0.4, status: "draft" });
    const first = await store.pictureState("p1");
    expect(first).toMatchObject({ ratio: 0.4, status: "draft" });
    expect(first!.updatedAt).toBeGreaterThan(0);
    await store.savePictureState("p1", { status: "done" });
    expect(await store.pictureState("p1")).toMatchObject({ ratio: 0.4, status: "done" });
    expect(await store.pictureState("other")).toBeNull();
  });

  it("loses neither a picture save nor stars awarded concurrently", async () => {
    const results = await Promise.all([
      store.savePictureState("p1", { ratio: 0.5, status: "draft" }),
      store.awardStar(),
      store.awardStar(),
    ]);
    const last = results[2];
    expect(last.stars).toBe(2);
    expect(last.pictures.p1).toMatchObject({ ratio: 0.5, status: "draft" });
    const reloaded = await store.progress();
    expect(reloaded.stars).toBe(2);
    expect(reloaded.pictures.p1).toMatchObject({ ratio: 0.5, status: "draft" });
    expect(JSON.parse(localStorage.getItem("ryzhik:progress")!)).toEqual(reloaded);
  });
});

describe("drafts", () => {
  it("saves, reads and clears a draft", async () => {
    expect(await store.draft("p1")).toBeNull();
    await store.saveDraft("p1", "data:image/png;base64,PAINT", "d1");
    const draft = await store.draft("p1");
    expect(draft).toMatchObject({ pictureId: "p1", paint: "data:image/png;base64,PAINT", drawingId: "d1" });
    expect(draft!.recovered).toBeUndefined();
    await store.clearDraft("p1");
    expect(await store.draft("p1")).toBeNull();
  });

  it("recovers a last-gasp sync save and drops it after a normal save", async () => {
    store.saveDraftSync("p2", "data:image/png;base64,NEW", "d2");
    const recovered = await store.draft("p2");
    expect(recovered).toMatchObject({ paint: "data:image/png;base64,NEW", drawingId: "d2", recovered: true });
    await store.saveDraft("p2", "data:image/png;base64,NEW");
    const settled = await store.draft("p2");
    expect(settled!.recovered).toBeUndefined();
    expect(localStorage.getItem("ryzhik:pending:p2")).toBeNull();
  });

  it("treats an empty sync paint as a wiped sheet", async () => {
    await store.saveDraft("p3", "data:image/png;base64,OLD");
    store.saveDraftSync("p3", "");
    expect(await store.draft("p3")).toBeNull();
    expect(localStorage.getItem("ryzhik:pending:p3")).toBeNull();
  });
});

describe("gallery drawings", () => {
  it("adds, finds, upserts and removes drawings, newest first", async () => {
    await store.addDrawing(drawing("d1", { createdAt: 1 }));
    await store.addDrawing(drawing("d2", { createdAt: 2 }));
    expect((await store.drawings()).map((item) => item.id)).toEqual(["d2", "d1"]);
    expect(await store.findDrawing("d1")).toMatchObject({ id: "d1", title: "Рисунок d1" });

    await store.upsertDrawing(drawing("d1", { title: "Новое название" }));
    const list = await store.drawings();
    expect(list).toHaveLength(2);
    expect((await store.findDrawing("d1"))!.title).toBe("Новое название");

    await store.removeDrawing("d1");
    expect((await store.drawings()).map((item) => item.id)).toEqual(["d2"]);
    expect(await store.findDrawing("d1")).toBeNull();
  });

  it("caps the gallery at DRAWING_LIMIT and drops the oldest record", async () => {
    for (let i = 0; i <= DRAWING_LIMIT; i++) {
      await store.upsertDrawing(drawing(`d${i}`));
    }
    const list = await store.drawings();
    expect(list).toHaveLength(DRAWING_LIMIT);
    expect(list[0].id).toBe(`d${DRAWING_LIMIT}`);
    expect(await store.findDrawing("d0")).toBeNull();
    expect(localStorage.getItem("ryzhik:idb:drawing:d0")).toBeNull();
    expect(await store.findDrawing(`d${DRAWING_LIMIT}`)).toBeTruthy();
  });

  it("migrates the legacy single-array gallery once", async () => {
    localStorage.setItem("ryzhik:idb:drawings", JSON.stringify([drawing("old1"), drawing("old2")]));
    const list = await store.drawings();
    expect(list.map((item) => item.id).sort()).toEqual(["old1", "old2"]);
    expect(localStorage.getItem("ryzhik:idb:drawings")).toBeNull();
    expect(localStorage.getItem("ryzhik:idb:drawing:old1")).toBeTruthy();
    expect(await store.findDrawing("old2")).toMatchObject({ id: "old2" });
  });

  it("resetProgress clears progress, drawings, drafts and pending copies", async () => {
    await store.awardStar();
    await store.savePictureState("p1", { ratio: 1, status: "done" });
    await store.addDrawing(drawing("d1"));
    await store.saveDraft("pic_d1", "data:image/png;base64,PAINT");
    store.saveDraftSync("p9", "data:image/png;base64,PENDING");
    await store.resetProgress();
    expect(await store.progress()).toEqual({ stars: 0, pictures: {} });
    expect(await store.drawings()).toEqual([]);
    expect(await store.draft("pic_d1")).toBeNull();
    expect(await store.draft("p9")).toBeNull();
    expect(localStorage.getItem("ryzhik:progress")).toBeNull();
    expect(localStorage.getItem("ryzhik:pending:p9")).toBeNull();
  });
});
