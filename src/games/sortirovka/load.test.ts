/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadPack } from "./load";

/**
 * v17: a level's pictures load lazily. A fast back must not build into a gone
 * stage, and a failed chunk offers one big «try again» button, not an empty field.
 */
const flush = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const stage = (): HTMLElement => document.body.appendChild(document.createElement("div"));

afterEach(() => {
  document.body.replaceChildren();
});

describe("loadPack", () => {
  it("keeps the child company while the pack is on its way, then builds once", async () => {
    const s = stage();
    let resolve!: (pack: { x: number }) => void;
    const build = vi.fn();
    loadPack(s, () => new Promise<{ x: number }>((r) => (resolve = r)), build, () => false);
    expect(s.querySelector(".so-wait")).not.toBeNull();
    expect(build).not.toHaveBeenCalled();
    resolve({ x: 1 });
    await flush();
    expect(build).toHaveBeenCalledWith({ x: 1 });
    expect(s.querySelector(".so-wait")).toBeNull();
  });

  it("a failed load offers one retry button that loads again and builds", async () => {
    const s = stage();
    let fail = true;
    const load = vi.fn(() => (fail ? Promise.reject(new Error("offline")) : Promise.resolve({ ok: true })));
    const build = vi.fn();
    loadPack(s, load, build, () => false);
    await flush();
    expect(build).not.toHaveBeenCalled();
    expect(s.querySelectorAll(".so-load")).toHaveLength(1);
    const button = s.querySelector<HTMLButtonElement>(".so-load button")!;
    expect(button.textContent).toContain("Ещё раз");
    fail = false;
    button.click();
    await flush();
    expect(build).toHaveBeenCalledWith({ ok: true });
    expect(s.querySelector(".so-load")).toBeNull();
    expect(s.querySelector(".so-wait")).toBeNull();
  });

  it("a second failure does not pile up retry boxes", async () => {
    const s = stage();
    const load = vi.fn(() => Promise.reject(new Error("offline")));
    loadPack(s, load, vi.fn(), () => false);
    await flush();
    s.querySelector<HTMLButtonElement>(".so-load button")!.click();
    await flush();
    expect(s.querySelectorAll(".so-load")).toHaveLength(1);
  });

  it("disposed before the pack arrives never builds", async () => {
    const s = stage();
    let disposed = false;
    let resolve!: (pack: { x: number }) => void;
    const build = vi.fn();
    loadPack(s, () => new Promise<{ x: number }>((r) => (resolve = r)), build, () => disposed);
    disposed = true;
    resolve({ x: 1 });
    await flush();
    expect(build).not.toHaveBeenCalled();
    expect(s.querySelector(".so-wait")).toBeNull();
  });

  it("a detached stage shows no retry box and never builds", async () => {
    const s = stage();
    s.remove();
    const build = vi.fn();
    loadPack(s, () => Promise.reject(new Error("offline")), build, () => false);
    await flush();
    expect(build).not.toHaveBeenCalled();
    expect(s.querySelector(".so-load")).toBeNull();
  });
});