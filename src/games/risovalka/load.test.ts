import { beforeEach, describe, expect, it, vi } from "vitest";
import { pictures, type PictureArt } from "./pictures";

// Every pack is wrapped so the test can see which pack was consulted, make
// an import fail once, or hide one picture inside an otherwise good pack.
const ctl = vi.hoisted(() => ({
  reads: {} as Record<string, number>,
  fail: new Set<string>(),
  omit: new Set<string>(),
}));

function counted(name: string, actual: { default: Record<string, PictureArt> }): { default: Record<string, PictureArt> } {
  return {
    get default() {
      ctl.reads[name] = (ctl.reads[name] ?? 0) + 1;
      if (ctl.fail.has(name)) throw new Error(`pack ${name} failed to load`);
      const art = { ...actual.default };
      for (const id of ctl.omit) delete art[id];
      return art;
    },
  };
}

vi.mock("./packs/p01", async () => counted("p01", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p01")));
vi.mock("./packs/p02", async () => counted("p02", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p02")));
vi.mock("./packs/p03", async () => counted("p03", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p03")));
vi.mock("./packs/p04", async () => counted("p04", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p04")));
vi.mock("./packs/p05", async () => counted("p05", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p05")));
vi.mock("./packs/p06", async () => counted("p06", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p06")));
vi.mock("./packs/p07", async () => counted("p07", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p07")));
vi.mock("./packs/p08", async () => counted("p08", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p08")));
vi.mock("./packs/p09", async () => counted("p09", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p09")));
vi.mock("./packs/p10", async () => counted("p10", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p10")));
vi.mock("./packs/p11", async () => counted("p11", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p11")));
vi.mock("./packs/p12", async () => counted("p12", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p12")));
vi.mock("./packs/p13", async () => counted("p13", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p13")));
vi.mock("./packs/p14", async () => counted("p14", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p14")));
vi.mock("./packs/p15", async () => counted("p15", await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p15")));

/** A fresh loader (its caches are module-level), with fresh pack counters. */
async function freshLoad(): Promise<typeof import("./load")> {
  vi.resetModules();
  return import("./load");
}

beforeEach(() => {
  ctl.reads = {};
  ctl.fail.clear();
  ctl.omit.clear();
});

describe("lazy picture loading", () => {
  it("loads all 172 pictures with strokes and fill merged into their metadata", async () => {
    const { loadAllPictures } = await freshLoad();
    const all = await loadAllPictures();
    expect(all).toHaveLength(172);
    expect(all.map((p) => p.id)).toEqual(pictures.map((p) => p.id));
    all.forEach((p, i) => {
      const meta = pictures[i]!;
      expect(p.title, p.id).toBe(meta.title);
      expect(p.world, p.id).toBe(meta.world);
      expect(p.ink, p.id).toBe(meta.ink);
      expect(p.done, p.id).toBe(meta.done);
      expect(p.strokes.length, p.id).toBe(meta.strokeCount);
      expect(p.strokes.every((d) => d.startsWith("M")), p.id).toBe(true);
      expect(p.fill.length, p.id).toBeGreaterThan(0);
    });
    // Each of the 15 packs was consulted exactly once for the whole set.
    expect(ctl.reads).toEqual(Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`p${String(i + 1).padStart(2, "0")}`, 1])));
  });

  it("returns one shared promise and object per id, and reads a pack once for many ids", async () => {
    const { loadPicture } = await freshLoad();
    const a = loadPicture("r5");
    const b = loadPicture("r5");
    expect(a).toBe(b);
    const c = loadPicture("r1");
    const [pa, pb, pc] = await Promise.all([a, b, c]);
    expect(pa).toBe(pb);
    expect(pc.id).toBe("r1");
    expect(ctl.reads).toEqual({ p01: 1 });
    // Later calls reuse the resolved promise and the very same object.
    expect(loadPicture("r5")).toBe(a);
    expect(await loadPicture("r5")).toBe(pa);
    const last = await loadPicture("r12");
    expect(last.id).toBe("r12");
    expect(await loadPicture("r12")).toBe(last);
    expect(ctl.reads).toEqual({ p01: 1 });
  });

  it("maps ids to the right packs, including the boundaries r12/r13, r24/r25 and r168/r169", async () => {
    const { loadPicture } = await freshLoad();
    const ids = ["r1", "r12", "r13", "r24", "r25", "r168", "r169", "r172"];
    const loaded = await Promise.all(ids.map((id) => loadPicture(id)));
    expect(loaded.map((p) => p.id)).toEqual(ids);
    expect(ctl.reads).toEqual({ p01: 1, p02: 1, p03: 1, p14: 1, p15: 1 });
    // The drawing data really comes from the mapped pack, not a neighbour.
    const p02 = (await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p02")).default;
    const p15 = (await vi.importActual<{ default: Record<string, PictureArt> }>("./packs/p15")).default;
    expect(loaded[2]!.strokes).toEqual(p02.r13!.strokes);
    expect(loaded[2]!.fill).toEqual(p02.r13!.fill);
    expect(loaded[6]!.strokes).toEqual(p15.r169!.strokes);
    expect(loaded[7]!.strokes).toEqual(p15.r172!.strokes);
  });

  it("rejects unknown ids without touching any pack, and does not cache the failure", async () => {
    const { loadPicture } = await freshLoad();
    await expect(loadPicture("r999")).rejects.toThrow("unknown picture r999");
    await expect(loadPicture("nope")).rejects.toThrow("unknown picture");
    await expect(loadPicture("r0")).rejects.toThrow("unknown picture");
    await expect(loadPicture("r999")).rejects.toThrow("unknown picture");
    expect(ctl.reads).toEqual({});
  });

  it("does not cache a failed pack import: concurrent callers share the failure, a retry loads again", async () => {
    const { loadPicture } = await freshLoad();
    ctl.fail.add("p01");
    const first = loadPicture("r2");
    const second = loadPicture("r2");
    expect(first).toBe(second);
    await expect(first).rejects.toThrow("pack p01 failed to load");
    await expect(second).rejects.toThrow("pack p01 failed to load");
    ctl.fail.delete("p01");
    const retry = loadPicture("r2");
    expect(retry).not.toBe(first);
    const pic = await retry;
    expect(pic.id).toBe("r2");
    expect(pic.strokes.length).toBe(pictures.find((p) => p.id === "r2")!.strokeCount);
    expect(ctl.reads.p01).toBe(2);
    // A sibling id in the same pack also works after the recovery.
    expect((await loadPicture("r3")).id).toBe("r3");
    expect(ctl.reads.p01).toBe(2);
  });

  it("rejects when a picture is missing from its pack, without breaking its siblings", async () => {
    ctl.omit.add("r1");
    const { loadPicture } = await freshLoad();
    await expect(loadPicture("r1")).rejects.toThrow("missing from its pack");
    const ok = await loadPicture("r2");
    expect(ok.id).toBe("r2");
    expect(ok.strokes.length).toBeGreaterThan(0);
  });
});
