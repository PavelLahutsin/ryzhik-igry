import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Wave 7 (T-56): the five games resolve their pictures through the bundled
 * painted art (`artImg`/`hasArt`) and the lazy `shape-registry`, never through
 * the synchronous `../teni/shapes` barrel. Importing that barrel here would
 * pull the whole 37 KB picture set into every game's startup chunk. This is a
 * source check so it stays true even for code paths a render test misses.
 */
const FILES = [
  "../zveri/animals.ts",
  "../tapni/scenes.ts",
  "../stikery/index.ts",
  "../bukvy/words.ts",
  "../sortirovka/things.ts",
];

describe("no eager teni/shapes barrel import", () => {
  it.each(FILES)("%s does not import the shapes barrel", (rel) => {
    const src = readFileSync(resolve(__dirname, rel), "utf8");
    expect(src, rel).not.toMatch(/from\s+["'][^"']*teni\/shapes["']/);
    expect(src, rel).not.toMatch(/import\s*\(\s*["'][^"']*teni\/shapes["']\s*\)/);
    expect(src, rel).not.toContain("teni/shapes");
  });

  it.each(FILES)("%s resolves art via artImg/hasArt or the shape registry", (rel) => {
    const src = readFileSync(resolve(__dirname, rel), "utf8");
    const usesArt = /artImg|hasArt|withArt/.test(src);
    const usesRegistry = /shape-registry|shape-meta/.test(src);
    expect(usesArt || usesRegistry, rel).toBe(true);
  });
});
