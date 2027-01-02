import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Граница стартового бандла: home.ts, daily.ts и gift.ts попадают в главный
 * index-*.js чанк и не должны тянуть за собой тяжёлые таблицы картинок
 * (shared/art, shared/objects, shared/assets). Только `import type` и прямые
 * импорты отдельных файлов картинок — иначе меню снова потолстеет.
 */

const SRC = resolve(__dirname, "..");
const HEAVY = ["shared/art", "shared/objects", "shared/assets"].map((m) => resolve(SRC, m));
const STARTUP = ["home/home.ts", "home/daily.ts", "home/groups.ts", "shared/gift.ts"];

const norm = (p: string): string => p.replace(/\.(ts|js)$/, "");

function heavyRuntimeImports(file: string): string[] {
  const abs = resolve(SRC, file);
  const source = readFileSync(abs, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
  const bad: string[] = [];
  const isHeavy = (spec: string): boolean => spec.startsWith(".") && HEAVY.includes(norm(resolve(dirname(abs), spec)));

  for (const m of source.matchAll(/\bimport\s+(type\s+)?([^'";]*?)\s+from\s*["']([^"']+)["']/g)) {
    const [, typeOnly, clause, spec] = m;
    if (typeOnly || !isHeavy(spec!)) continue;
    const named = clause!.match(/\{([\s\S]*)\}/);
    const runtime =
      !named || // default или namespace импорт
      named[1]!.split(",").some((part) => part.trim().length > 0 && !/^type\s/.test(part.trim()));
    if (runtime) bad.push(spec!);
  }
  for (const m of source.matchAll(/\bimport\s*["']([^"']+)["']/g)) if (isHeavy(m[1]!)) bad.push(m[1]!);
  for (const m of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) if (isHeavy(m[1]!)) bad.push(m[1]!);
  return bad;
}

describe("стартовый бандл остаётся тонким", () => {
  for (const file of STARTUP) {
    it(`${file}: без runtime-импортов shared/art, shared/objects, shared/assets`, () => {
      expect(heavyRuntimeImports(file), file).toEqual([]);
    });
  }
});

/**
 * Регрессия Pass 1: CSS оболочки живёт в выпущенных .css-файлах (?url),
 * а не строками ?inline внутри index-*.js. Иначе стартовый чанк снова
 * потолстеет на десятки килобайт.
 */
describe("стартовый CSS не возвращается в index-*.js", () => {
  const mainSource = (): string =>
    readFileSync(resolve(SRC, "main.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "");

  it("main.ts не импортирует base.css, overlays.css и home.css как ?inline", () => {
    const inlineCss = [...mainSource().matchAll(/\bimport\s+(?:[^'";]*?\s+from\s+)?["']([^"']+\.css\?inline)["']/g)].map((m) => m[1]);
    expect(inlineCss).toEqual([]);
  });

  it("main.ts подключает base/home через ?url, а overlays — обычным импортом", () => {
    const source = mainSource();
    expect(source).toMatch(/import\s+baseCssUrl\s+from\s+["']\.\/shared\/base\.css\?url["']/);
    expect(source).toMatch(/import\s+homeCssUrl\s+from\s+["']\.\/home\/home\.css\?url["']/);
    expect(source).toMatch(/import\s+["']\.\/shared\/overlays\.css["']/);
  });
});
