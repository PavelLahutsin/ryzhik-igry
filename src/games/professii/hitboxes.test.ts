import { describe, expect, it } from "vitest";
import { catTreeScene, clinicScene, forestFireScene, houseFireScene, kitchenScene, roomScene } from "./art";
import { levels } from "./data";

/**
 * Геометрия хит-зон всех шести сцен. Зоны не должны пересекаться и обязаны
 * держать зазор CLEARANCE, чтобы детский тап попадал ровно в одну зону.
 * Тест ловит возврат старых наложений: tabletki/knigi, neck/mouth/paw/body,
 * tree/cat (там зазор был всего 0.7) и embers/fire-a.
 */

type Zone = { id: string; tag: string; attrs: Record<string, number> };

function attrsOf(s: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of s.matchAll(/([a-z-]+)="(-?[\d.]+)"/g)) out[m[1]!] = Number(m[2]);
  return out;
}

function zonesOf(markup: string): Zone[] {
  const zones: Zone[] = [];
  for (const m of markup.matchAll(/<(rect|circle|ellipse) class="pr-zone" data-zone="([^"]+)"([^>]*?)\/>/g))
    zones.push({ id: m[2]!, tag: m[1]!, attrs: attrsOf(m[3]!) });
  for (const m of markup.matchAll(/<g class="pr-thing" data-thing="([^"]+)">[\s\S]*?<(rect|circle|ellipse) class="pr-thing__hit"([^>]*?)\/>/g))
    zones.push({ id: m[1]!, tag: m[2]!, attrs: attrsOf(m[3]!) });
  return zones;
}

function bbox(z: Zone): { x0: number; y0: number; x1: number; y1: number } {
  const a = z.attrs;
  if (z.tag === "circle") return { x0: a.cx! - a.r!, y0: a.cy! - a.r!, x1: a.cx! + a.r!, y1: a.cy! + a.r! };
  if (z.tag === "ellipse") return { x0: a.cx! - a.rx!, y0: a.cy! - a.ry!, x1: a.cx! + a.rx!, y1: a.cy! + a.ry! };
  return { x0: a.x!, y0: a.y!, x1: a.x! + a.width!, y1: a.y! + a.height! };
}

/** Точка строго внутри фигуры, раздутой на m (для rect со скруглением — точное расширение). */
function inside(z: Zone, x: number, y: number, m: number): boolean {
  const a = z.attrs;
  if (z.tag === "circle") return (x - a.cx!) ** 2 + (y - a.cy!) ** 2 < (a.r! + m) ** 2;
  if (z.tag === "ellipse") return ((x - a.cx!) / (a.rx! + m)) ** 2 + ((y - a.cy!) / (a.ry! + m)) ** 2 < 1;
  const x0 = a.x! - m;
  const y0 = a.y! - m;
  const x1 = a.x! + a.width! + m;
  const y1 = a.y! + a.height! + m;
  if (x <= x0 || x >= x1 || y <= y0 || y >= y1) return false;
  const rx = Math.min((a.rx ?? 0) + m, (x1 - x0) / 2);
  const ry = Math.min((a.ry ?? a.rx ?? 0) + m, (y1 - y0) / 2);
  const cx = Math.min(Math.max(x, x0 + rx), x1 - rx);
  const cy = Math.min(Math.max(y, y0 + ry), y1 - ry);
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
}

/** Минимальный зазор между зонами в единицах сцены (сейчас наименьший — 2). */
const CLEARANCE = 1.5;
const M = CLEARANCE / 2;

/** Пересечение фигур, раздутых на M: общая внутренняя точка на мелкой сетке. */
function tooClose(a: Zone, b: Zone): boolean {
  const A = bbox(a);
  const B = bbox(b);
  const x0 = Math.max(A.x0, B.x0) - M;
  const x1 = Math.min(A.x1, B.x1) + M;
  const y0 = Math.max(A.y0, B.y0) - M;
  const y1 = Math.min(A.y1, B.y1) + M;
  if (x1 <= x0 || y1 <= y0) return false;
  const nx = Math.max(1, Math.ceil((x1 - x0) / 0.25));
  const ny = Math.max(1, Math.ceil((y1 - y0) / 0.25));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = x0 + ((i + 0.5) / nx) * (x1 - x0);
      const y = y0 + ((j + 0.5) / ny) * (y1 - y0);
      if (inside(a, x, y, M) && inside(b, x, y, M)) return true;
    }
  return false;
}

const SCENES: Array<{ name: string; markup: string; zones: string[]; things: string[] }> = [
  { name: "clinicScene(zayka)", markup: clinicScene("zayka"), zones: ["mouth", "forehead", "neck", "paw", "body"], things: [] },
  { name: "clinicScene(kotik)", markup: clinicScene("kotik"), zones: ["mouth", "forehead", "neck", "paw", "body"], things: [] },
  { name: "clinicScene(mishka)", markup: clinicScene("mishka"), zones: ["mouth", "forehead", "neck", "paw", "body"], things: [] },
  { name: "houseFireScene", markup: houseFireScene(), zones: ["hydrant", "fire-a", "fire-b", "fire-c"], things: [] },
  { name: "catTreeScene", markup: catTreeScene(), zones: ["tree", "cat"], things: [] },
  { name: "forestFireScene", markup: forestFireScene(), zones: ["pond", "embers", "fire-a", "fire-b"], things: [] },
  { name: "kitchenScene", markup: kitchenScene(), zones: [], things: ["plita", "chaynik", "nozh", "spichki", "himiya", "frukty", "cvetok", "chasy"] },
  { name: "roomScene", markup: roomScene(), zones: [], things: ["rozetka", "utyug", "nozhnicy", "tabletki", "okno", "mishka", "knigi", "myach", "lampa"] },
];

const REQUIRED: Record<string, string[]> = {
  rect: ["x", "y", "width", "height"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
};

describe("professii hit-zones: presence and bounds", () => {
  for (const s of SCENES) {
    it(`${s.name}: все ожидаемые зоны на месте, положительные и внутри 0 0 1000 800`, () => {
      expect(s.markup).toContain('viewBox="0 0 1000 800"');
      const zones = zonesOf(s.markup);
      expect(zones.map((z) => z.id).sort(), s.name).toEqual([...s.zones, ...s.things].sort());
      for (const z of zones) {
        for (const key of REQUIRED[z.tag]!) expect(Number.isFinite(z.attrs[key]), `${s.name} ${z.id} ${key}`).toBe(true);
        if (z.tag === "rect") {
          expect(z.attrs.width!, `${s.name} ${z.id}`).toBeGreaterThan(0);
          expect(z.attrs.height!, `${s.name} ${z.id}`).toBeGreaterThan(0);
        }
        if (z.tag === "circle") expect(z.attrs.r!, `${s.name} ${z.id}`).toBeGreaterThan(0);
        if (z.tag === "ellipse") {
          expect(z.attrs.rx!, `${s.name} ${z.id}`).toBeGreaterThan(0);
          expect(z.attrs.ry!, `${s.name} ${z.id}`).toBeGreaterThan(0);
        }
        const b = bbox(z);
        expect(b.x0, `${s.name} ${z.id}`).toBeGreaterThanOrEqual(0);
        expect(b.y0, `${s.name} ${z.id}`).toBeGreaterThanOrEqual(0);
        expect(b.x1, `${s.name} ${z.id}`).toBeLessThanOrEqual(1000);
        expect(b.y1, `${s.name} ${z.id}`).toBeLessThanOrEqual(800);
      }
    });
  }
});

describe("professii hit-zones: no overlap", () => {
  for (const s of SCENES) {
    it(`${s.name}: зоны не пересекаются и держат зазор ${CLEARANCE}`, () => {
      const zones = zonesOf(s.markup);
      for (let i = 0; i < zones.length; i++)
        for (let j = i + 1; j < zones.length; j++)
          expect(tooClose(zones[i]!, zones[j]!), `${s.name}: ${zones[i]!.id} × ${zones[j]!.id}`).toBe(false);
    });
  }

  it("каждая зона и вещь из уровней есть в своей сцене", () => {
    const byName = new Map(SCENES.map((s) => [s.name, zonesOf(s.markup).map((z) => z.id)]));
    const sceneOf: Record<string, string> = {
      zayka: "clinicScene(zayka)",
      kotik: "clinicScene(kotik)",
      mishka: "clinicScene(mishka)",
      "house-fire": "houseFireScene",
      "cat-tree": "catTreeScene",
      "forest-fire": "forestFireScene",
    };
    for (const l of levels) {
      if (l.kind === "steps") {
        const ids = byName.get(sceneOf[l.scene]!)!;
        for (const step of l.steps) expect(ids, `${l.id} ${step.zone}`).toContain(step.zone);
      }
      if (l.kind === "safety") {
        const ids = byName.get(l.room === "kitchen" ? "kitchenScene" : "roomScene")!;
        for (const t of l.things) expect(ids, `${l.id} ${t.id}`).toContain(t.id);
      }
    }
  });
});
