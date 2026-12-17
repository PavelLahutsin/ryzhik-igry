import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("draws the toy backdrop in visible colour", () => {
  const css = readFileSync(new URL("./base.css", import.meta.url), "utf8");
  const body = css.slice(css.indexOf("body {"), css.indexOf("button {"));
  const strokes = [...body.matchAll(/stroke-opacity='([0-9.]+)'/g)].map((m) => Number(m[1]));
  const fills = [...body.matchAll(/fill-opacity='([0-9.]+)'/g)].map((m) => Number(m[1]));
  expect(strokes.length).toBeGreaterThanOrEqual(4);
  expect(Math.min(...strokes)).toBeGreaterThanOrEqual(0.5);
  expect(fills.length).toBeGreaterThanOrEqual(4);
  expect(Math.min(...fills)).toBeGreaterThanOrEqual(0.4);
  expect(body).not.toContain("stroke-opacity='.17'");
  const colours = new Set([...body.matchAll(/(?:fill|stroke)='%23([0-9a-f]{6})'/g)].map((m) => m[1]));
  expect(colours.size).toBeGreaterThanOrEqual(5);
});
