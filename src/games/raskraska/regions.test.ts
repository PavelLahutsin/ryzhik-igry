import { describe, expect, it } from "vitest";
import { buildRegionLabels, labelRegions, nearestLabel, paintLabel, regionBounds } from "./regions";

/** "#" is an ink barrier, "." is paper. */
function barrierFrom(rows: string[]): { barrier: Uint8Array; w: number; h: number } {
  const h = rows.length;
  const w = rows[0].length;
  const barrier = new Uint8Array(w * h);
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) if (row[x] === "#") barrier[y * w + x] = 1;
  });
  return { barrier, w, h };
}

function alphaFrom(rows: string[]): { alpha: Uint8Array; w: number; h: number } {
  const { barrier, w, h } = barrierFrom(rows);
  const alpha = new Uint8Array(barrier.length);
  for (let i = 0; i < barrier.length; i++) alpha[i] = barrier[i] ? 255 : 0;
  return { alpha, w, h };
}

function white(w: number, h: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
    data[i + 3] = 255;
  }
  return data;
}

describe("labelRegions", () => {
  it("splits the sheet at an ink wall and keeps barrier pixels at 0", () => {
    const { barrier, w, h } = barrierFrom([
      "..#..",
      "..#..",
      "..#..",
      "..#..",
      "..#..",
    ]);
    const labels = labelRegions(barrier, w, h);
    const left = labels[0];
    const right = labels[4];
    expect(left).toBeGreaterThan(0);
    expect(right).toBeGreaterThan(0);
    expect(left).not.toBe(right);
    for (let y = 0; y < h; y++) {
      expect(labels[y * w + 2]).toBe(0);
      for (let x = 0; x < 2; x++) expect(labels[y * w + x]).toBe(left);
      for (let x = 3; x < 5; x++) expect(labels[y * w + x]).toBe(right);
    }
  });

  it("gives disconnected regions distinct labels", () => {
    const { barrier, w, h } = barrierFrom([
      "#####",
      "#.#.#",
      "#####",
      "#...#",
      "#####",
    ]);
    const labels = labelRegions(barrier, w, h);
    const a = labels[1 * w + 1];
    const b = labels[1 * w + 3];
    const c = labels[3 * w + 2];
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(0);
    expect(c).toBeGreaterThan(0);
    expect(new Set([a, b, c]).size).toBe(3);
    expect(labels[3 * w + 1]).toBe(c);
    expect(labels[3 * w + 3]).toBe(c);
  });

  it("merges provisional labels that join around a wall", () => {
    const { barrier, w, h } = barrierFrom([
      ".#.",
      ".#.",
      "...",
    ]);
    const labels = labelRegions(barrier, w, h);
    const ids = new Set<number>();
    for (const id of labels) if (id) ids.add(id);
    expect(ids.size).toBe(1);
    expect(labels[0]).toBe(labels[2]);
    expect(labels[2 * w + 1]).toBe(labels[0]);
  });

  it("returns no regions for an all-ink sheet", () => {
    const { barrier, w, h } = barrierFrom(["####", "####", "####", "####"]);
    const labels = labelRegions(barrier, w, h);
    expect(labels.length).toBe(16);
    expect(labels.every((id) => id === 0)).toBe(true);
  });

  it("survives empty, zero-size and malformed buffers", () => {
    expect(labelRegions(new Uint8Array(0), 0, 0).length).toBe(0);
    expect(labelRegions(new Uint8Array(0), 0, 5).length).toBe(0);
    const short = labelRegions(new Uint8Array(2), 5, 5);
    expect(short.length).toBe(25);
    const empty = labelRegions(new Uint8Array(0), 3, 3);
    expect(empty.length).toBe(9);
    expect(empty.every((id) => id === 1)).toBe(true);
  });
});

describe("buildRegionLabels", () => {
  it("keeps closed regions on both sides of an ink barrier apart", () => {
    const rows = Array.from({ length: 24 }, () => ".".repeat(12) + "#" + ".".repeat(11));
    const { alpha, w, h } = alphaFrom(rows);
    const labels = buildRegionLabels(alpha, w, h);
    const left = labels[12 * w + 2];
    const right = labels[12 * w + 20];
    expect(left).toBeGreaterThan(0);
    expect(right).toBeGreaterThan(0);
    expect(left).not.toBe(right);
    for (let y = 0; y < h; y++) expect(labels[y * w + 12]).toBe(0);
  });

  it("closing seals a 2px break so paint cannot leak through the wall", () => {
    const size = 24;
    const rows: string[] = [];
    for (let y = 0; y < size; y++) {
      let row = "";
      for (let x = 0; x < size; x++) {
        const wall = (x === 4 || x === 19) && y >= 4 && y <= 19
          || (y === 4 || y === 19) && x >= 4 && x <= 19;
        const gap = y === 4 && (x === 11 || x === 12);
        row += wall && !gap ? "#" : ".";
      }
      rows.push(row);
    }
    const { alpha, w, h } = alphaFrom(rows);
    const sealed = buildRegionLabels(alpha, w, h);
    const inside = sealed[12 * w + 12];
    const outside = sealed[1 * w + 1];
    expect(inside).toBeGreaterThan(0);
    expect(outside).toBeGreaterThan(0);
    expect(inside).not.toBe(outside);

    const open = buildRegionLabels(alpha, w, h, { closingRadius: 0 });
    expect(open[12 * w + 12]).toBe(open[1 * w + 1]);
  });

  it("handles an empty buffer without throwing", () => {
    expect(buildRegionLabels(new Uint8Array(0), 0, 0).length).toBe(0);
  });

  it("rejects invalid mask and fringe options", () => {
    const { alpha, w, h } = alphaFrom(["...", "...", "..."]);
    expect(() => buildRegionLabels(alpha, w, h, { inkThreshold: 0 })).toThrow("Invalid region mask options");
    expect(() => buildRegionLabels(alpha, w, h, { inkThreshold: 300 })).toThrow("Invalid region mask options");
    expect(() => buildRegionLabels(alpha, w, h, { closingRadius: 3 as 0 })).toThrow("Invalid region mask options");
    expect(() => buildRegionLabels(alpha, w, h, { fringeRadius: 3 as 0 })).toThrow("Invalid fringe radius");
  });
});

describe("nearestLabel", () => {
  function labelsWith(w: number, h: number, spots: Array<[number, number, number]>): Uint32Array {
    const labels = new Uint32Array(w * h);
    for (const [x, y, id] of spots) labels[y * w + x] = id;
    return labels;
  }

  it("returns the exact hit, including fractional coordinates", () => {
    const labels = labelsWith(5, 5, [[1, 2, 3]]);
    expect(nearestLabel(labels, 5, 5, 1, 2, 0)).toBe(3);
    expect(nearestLabel(labels, 5, 5, 1.4, 2.1, 0)).toBe(3);
    expect(nearestLabel(labels, 5, 5, 2, 2, 0)).toBe(0);
  });

  it("clamps taps outside the sheet to the nearest edge pixel", () => {
    const labels = labelsWith(5, 5, [[0, 2, 3], [4, 2, 4]]);
    expect(nearestLabel(labels, 5, 5, -1, 2, 1)).toBe(3);
    expect(nearestLabel(labels, 5, 5, 5, 2, 1)).toBe(4);
    expect(nearestLabel(labels, 5, 5, 2, -1, 1)).toBe(0);
    expect(nearestLabel(labels, 5, 5, -3, 2, 1)).toBe(0);
    expect(nearestLabel(labels, 5, 5, 5, 2, 0)).toBe(0);
  });

  it("finds the nearest region when the tap lands on an ink line", () => {
    const labels = labelsWith(5, 5, [[1, 2, 3], [3, 2, 4]]);
    expect(nearestLabel(labels, 5, 5, 2, 2, 1)).toBe(3);
    expect(nearestLabel(labels, 5, 5, 2, 2, 0)).toBe(0);
    const closer = labelsWith(5, 5, [[0, 2, 3], [3, 2, 4]]);
    expect(nearestLabel(closer, 5, 5, 2, 2, 2)).toBe(4);
  });

  it("returns 0 when no region sits within the radius", () => {
    const labels = labelsWith(9, 9, [[0, 0, 7]]);
    expect(nearestLabel(labels, 9, 9, 5, 5, 2)).toBe(0);
    expect(nearestLabel(labels, 9, 9, 5, 5, 8)).toBe(7);
  });

  it("works on a 1x1 sheet and its edge pixels", () => {
    const labels = labelsWith(1, 1, [[0, 0, 5]]);
    expect(nearestLabel(labels, 1, 1, 0, 0, 0)).toBe(5);
    expect(nearestLabel(labels, 1, 1, 1, 0, 1)).toBe(5);
    expect(nearestLabel(labels, 1, 1, 2, 0, 1)).toBe(0);
    expect(nearestLabel(labels, 1, 1, -1, -1, 1)).toBe(0);
  });
});

describe("regionBounds", () => {
  it("returns exact boxes for L-shaped, single-pixel and bar regions", () => {
    const w = 5;
    const h = 4;
    const labels = new Uint32Array(w * h);
    // L-shaped region 1.
    for (const [x, y] of [[0, 0], [0, 1], [0, 2], [1, 2]]) labels[y * w + x] = 1;
    // 1x1 region 2.
    labels[3 * w + 4] = 2;
    // Horizontal bar region 3.
    labels[0 * w + 2] = 3;
    labels[0 * w + 3] = 3;
    const bounds = regionBounds(labels, w, h);
    expect(bounds.size).toBe(3);
    expect(bounds.get(1)).toEqual({ x: 0, y: 0, w: 2, h: 3 });
    expect(bounds.get(2)).toEqual({ x: 4, y: 3, w: 1, h: 1 });
    expect(bounds.get(3)).toEqual({ x: 2, y: 0, w: 2, h: 1 });
  });

  it("matches the regions produced by labelRegions", () => {
    const { barrier, w, h } = barrierFrom([
      "..#..",
      "..#..",
      "..#..",
      "..#..",
      "..#..",
    ]);
    const labels = labelRegions(barrier, w, h);
    const bounds = regionBounds(labels, w, h);
    expect(bounds.size).toBe(2);
    expect(bounds.get(labels[0])).toEqual({ x: 0, y: 0, w: 2, h: 5 });
    expect(bounds.get(labels[4])).toEqual({ x: 3, y: 0, w: 2, h: 5 });
  });

  it("returns an empty map for an empty label buffer", () => {
    expect(regionBounds(new Uint32Array(0), 0, 0).size).toBe(0);
    expect(regionBounds(new Uint32Array(16), 4, 4).size).toBe(0);
  });
});

describe("paintLabel", () => {
  const { barrier, w, h } = barrierFrom([
    "...#..",
    "...#..",
    "...#..",
    "...#..",
  ]);
  const labels = labelRegions(barrier, w, h);
  const left = labels[0];
  const right = labels[5];
  const bounds = regionBounds(labels, w, h);

  it("paints pixel-identical output in full-sheet and rect mode", () => {
    const full = white(w, h);
    const changedFull = paintLabel(labels, left, full, 10, 200, 30);
    expect(changedFull).toBe(12);

    const box = bounds.get(left)!;
    const rectData = white(box.w, box.h);
    const changedRect = paintLabel(labels, left, rectData, 10, 200, 30, { ...box, stride: w });
    expect(changedRect).toBe(12);
    for (let y = box.y; y < box.y + box.h; y++) {
      for (let x = box.x; x < box.x + box.w; x++) {
        const p = (y * w + x) * 4;
        const q = ((y - box.y) * box.w + (x - box.x)) * 4;
        expect([rectData[q], rectData[q + 1], rectData[q + 2], rectData[q + 3]])
          .toEqual([full[p], full[p + 1], full[p + 2], full[p + 3]]);
      }
    }
    // Pixels outside the region keep the paper colour in full mode.
    for (let y = 0; y < h; y++) {
      const p = (y * w + 3) * 4;
      expect([full[p], full[p + 1], full[p + 2], full[p + 3]]).toEqual([255, 255, 255, 255]);
    }
  });

  it("is idempotent: repainting the same colour changes nothing", () => {
    const data = white(w, h);
    expect(paintLabel(labels, left, data, 10, 200, 30)).toBe(12);
    const before = data.slice();
    expect(paintLabel(labels, left, data, 10, 200, 30)).toBe(0);
    expect(data).toEqual(before);
    const box = bounds.get(left)!;
    const rectData = white(box.w, box.h);
    expect(paintLabel(labels, left, rectData, 10, 200, 30, { ...box, stride: w })).toBe(12);
    expect(paintLabel(labels, left, rectData, 10, 200, 30, { ...box, stride: w })).toBe(0);
  });

  it("counts a same-colour pixel with a wrong alpha as changed", () => {
    const data = white(w, h);
    paintLabel(labels, left, data, 10, 200, 30);
    data[3] = 0;
    expect(paintLabel(labels, left, data, 10, 200, 30)).toBe(1);
    expect(data[3]).toBe(255);
  });

  it("ignores id 0 and never touches pixels of other labels", () => {
    const data = white(w, h);
    paintLabel(labels, right, data, 0, 0, 255);
    const before = data.slice();
    expect(paintLabel(labels, 0, data, 255, 0, 0)).toBe(0);
    expect(data).toEqual(before);
    expect(paintLabel(labels, left, data, 10, 200, 30)).toBe(12);
    for (let y = 0; y < h; y++) {
      for (const x of [4, 5]) {
        const p = (y * w + x) * 4;
        expect([data[p], data[p + 1], data[p + 2], data[p + 3]]).toEqual([0, 0, 255, 255]);
      }
    }
  });
});
