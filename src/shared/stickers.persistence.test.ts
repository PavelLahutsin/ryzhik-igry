/** @vitest-environment jsdom */
import { beforeEach, expect, it, vi } from "vitest";
import { platform } from "./platform";
import { albumProgress, markStickerShown, newStickers, STICKERS } from "./stickers";

vi.mock("./audio", () => ({ audio: {} }));
const summary = vi.hoisted(() => vi.fn());
vi.mock("../games/registry", () => ({ games: [{ id: "bukvy", summary }] }));
beforeEach(() => { localStorage.clear(); summary.mockReset(); });

it("retains awards from an older installation during a failed summary", async () => {
  await platform.storage.set("stickers", { shown: 3 });
  summary.mockRejectedValue(new Error("offline"));
  expect((await albumProgress()).have).toBe(3);
  expect(await newStickers()).toEqual([]);
});

it("does not lose a notification if the child leaves before the praise card appears", async () => {
  summary.mockResolvedValue({ unit: "stars", got: 8 });
  expect(await newStickers()).toEqual(STICKERS.slice(0, 2));
  summary.mockResolvedValue({ unit: "stars", got: 0 });
  expect(await newStickers()).toEqual(STICKERS.slice(0, 2));
  await Promise.all([markStickerShown(STICKERS[1]), markStickerShown(STICKERS[0])]);
  expect(await newStickers()).toEqual([]);
  expect((await albumProgress()).have).toBe(2);
});
