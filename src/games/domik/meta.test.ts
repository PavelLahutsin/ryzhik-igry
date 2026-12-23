/**
 * Лёгкая мета сцен (meta.ts) и полные сцены (scenes.ts) должны совпадать:
 * экран выбора читает мету, а игра собирает сцену из меты и комнаты.
 */
import { describe, expect, it } from "vitest";
import { allFinds, assembleScene, PHRASES, SCENE_META } from "./meta";
import { SCENES } from "./scenes";

describe("«Домик Рыжика» — мета и сцены", () => {
  it("сцены идут в том же порядке и с теми же id, что и мета", () => {
    expect(SCENES.map((s) => s.id)).toEqual(SCENE_META.map((m) => m.id));
    expect(SCENES.length).toBe(SCENE_META.length);
  });

  it("название, сезон, пол, лампа, места и герои совпадают у каждой сцены", () => {
    for (let i = 0; i < SCENES.length; i++) {
      const s = SCENES[i]!;
      const m = SCENE_META[i]!;
      expect(s.title, m.id).toBe(m.title);
      expect(s.season, m.id).toBe(m.season);
      expect(s.floor, m.id).toBe(m.floor);
      expect(s.indoorLamp, m.id).toBe(m.indoorLamp);
      expect(s.icon, m.id).toBe(m.icon);
      expect(s.seats, m.id).toEqual(m.seats);
      expect(s.cast, m.id).toEqual(m.cast);
      expect(typeof s.back, m.id).toBe("function");
    }
  });

  it("предметы сцены совпадают с метой по id, имени, тапу и числу состояний", () => {
    for (let i = 0; i < SCENES.length; i++) {
      const s = SCENES[i]!;
      const m = SCENE_META[i]!;
      expect(s.props.length, m.id).toBe(m.props.length);
      for (let j = 0; j < s.props.length; j++) {
        const p = s.props[j]!;
        const mp = m.props[j]!;
        expect(p.id, m.id).toBe(mp.id);
        expect(p.name, m.id).toBe(mp.name);
        expect(p.tap, m.id).toBe(mp.tap);
        expect(p.n, m.id).toBe(mp.n);
        expect(typeof p.art, `${m.id}:${p.id}`).toBe("function");
        expect(typeof p.x, `${m.id}:${p.id}`).toBe("number");
        expect(typeof p.y, `${m.id}:${p.id}`).toBe("number");
        expect(typeof p.w, `${m.id}:${p.id}`).toBe("number");
        expect(typeof p.h, `${m.id}:${p.id}`).toBe("number");
      }
    }
  });

  it("assembleScene берёт картинку каждого предмета из комнаты", () => {
    for (let i = 0; i < SCENES.length; i++) {
      const m = SCENE_META[i]!;
      const room = { back: () => "<svg/>", props: Object.fromEntries(m.props.map((p) => [p.id, { x: 1, y: 2, w: 3, h: 4, art: () => "<g/>" }])) };
      const built = assembleScene(m, room);
      expect(built.id).toBe(m.id);
      expect(built.props.map((p) => p.id)).toEqual(m.props.map((p) => p.id));
      for (const p of built.props) {
        expect(p.x).toBe(1);
        expect(p.art({ night: false, n: 0, on: false })).toBe("<g/>");
      }
    }
  });

  it("счёт сюрпризов считает каждый предмет с реакцией, каждое место, любимую еду и ночь", () => {
    const finds = allFinds();
    expect(finds).toContain("night");
    let expected = 1;
    for (const m of SCENE_META) {
      for (const p of m.props) if (p.tap !== "none") expected++;
      expected += m.seats.length;
    }
    expected += Object.keys(PHRASES).length;
    expect(finds.length).toBe(expected);
    expect(new Set(finds).size).toBe(finds.length);
  });

  it("у каждого героя есть реплики", () => {
    for (const m of SCENE_META) for (const c of m.cast) expect(PHRASES[c.id].length).toBeGreaterThan(0);
  });
});
