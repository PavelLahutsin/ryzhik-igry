import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAR_ASPECT, CHAR_HEIGHT, clampFoot, cycle, fitWorld, nearestSeat, react, WORLD_H, WORLD_W } from "./logic";
import { allFinds, PHRASES, SCENES } from "./scenes";

describe("domik", () => {
  it("fits the whole scene on wide screens and scrolls on tall phones", () => {
    const wide = fitWorld(1280, 700);
    expect(wide.scroll).toBe(false);
    expect(wide.w / wide.h).toBeCloseTo(WORLD_W / WORLD_H);
    expect(fitWorld(390, 700).scroll).toBe(true);
    const side = fitWorld(800, 300);
    expect(side.h).toBeGreaterThan(300);
    expect(side.w).toBeLessThanOrEqual(800);
  });
  it("snaps to a free seat nearby only", () => {
    const seats = [{ id: "bed", x: 100, y: 100, pose: "sleep" as const }];
    expect(nearestSeat(seats, 150, 120, new Set())?.id).toBe("bed");
    expect(nearestSeat(seats, 150, 120, new Set(["bed"]))).toBeNull();
    expect(nearestSeat(seats, 600, 600, new Set())).toBeNull();
  });
  it("everyone eats, the favourite gets hearts, toys are for play", () => {
    expect(react("belka", "cone")).toBe("love");
    expect(react("belka", "apple")).toBe("yum");
    expect(react("mishka", "ball")).toBe("play");
  });
  it("starts mama clear of the radio", () => {
    const dom = SCENES.find((s) => s.id === "dom")!;
    const radio = dom.props.find((p) => p.id === "radio")!;
    const mama = dom.cast.find((c) => c.id === "mama")!;
    const cx = radio.x + radio.w / 2;
    const cy = radio.y + radio.h / 2;
    const w = CHAR_HEIGHT.mama * CHAR_ASPECT.mama;
    const covers = Math.abs(mama.x - cx) < w * 0.55 && cy < mama.y && cy > mama.y - CHAR_HEIGHT.mama;
    expect(covers).toBe(false);
  });
  it("keeps characters in the world and cycles counters", () => {
    expect(clampFoot(-50, 100, 600)).toEqual({ x: 60, y: 600 });
    expect(cycle(3, 4)).toBe(0);
  });
  it("has nine scenes with unique props and a list of finds", () => {
    expect(SCENES.map((s) => s.id)).toEqual(["dom", "sad", "les", "rechka", "detskaya", "plyazh", "dvor", "cherdak", "veranda"]);
    const finds = allFinds();
    expect(new Set(finds).size).toBe(finds.length);
    expect(finds.length).toBeGreaterThan(20);
    for (const scene of SCENES) {
      expect(scene.props.filter(p => p.tap !== "none").length, scene.id).toBeGreaterThanOrEqual(6);
      expect(new Set(scene.props.map(p => p.id)).size).toBe(scene.props.length);
      expect(new Set(scene.cast.map(c => c.id)).size).toBe(scene.cast.length);
      for (const c of scene.cast) expect(c.y).toBeGreaterThanOrEqual(scene.floor);
      for (const p of scene.props) {
        expect(p.x + p.w, p.id).toBeLessThanOrEqual(WORLD_W);
        expect(p.art({ night: false, n: p.n ?? 0, on: false })).toMatch(/<(svg|img)/);
        expect(p.art({ night: true, n: 0, on: true })).toMatch(/<(svg|img)/);
      }
    }
  });
  it("uses warm, gender-neutral phrases with terminal punctuation", () => {
    for (const lines of Object.values(PHRASES)) for (const line of lines) {
      expect(line).not.toMatch(/(?:молодец|умница|сынок|доченька|пришёл|пришла|какой|какая)/iu);
      expect(line).toMatch(/[.!?…]$/u);
    }
  });
  it("keeps all nine room cards on a short landscape screen", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr))");
    expect(css).toMatch(/@media \(max-height: 500px\) \{[\s\S]*?\.game--domik \.dm-tab \{[\s\S]*?min-height: 64px/);
  });
  it("keeps the room name readable when the play bar is crowded", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.game--domik\.screen--play \.toolbar \{[\s\S]*?grid-template-rows: auto auto/);
    expect(css).toMatch(/\.game--domik\.screen--play \.toolbar \{[\s\S]*?flex: none/);
    expect(css).toMatch(/\.game--domik \.toolbar__title \{[\s\S]*?overflow: visible/);
  });
});
