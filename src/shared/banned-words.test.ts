import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

/**
 * Child-facing copy must not use the banned praise words or call a game «3D».
 * Parent-only screens and the parent fields of «Как играть» are allowlisted:
 * they speak to an adult («вы») and may quote a banned word when explaining the rule.
 * «Вырасти сад» and «Колыбельные» are out of this scan.
 */
const FORMS = [
  "молод(?:ец|ц(?:а|у|ом|е|ы|ов|ам|ами|ах))",
  "умниц(?:а|ы|е|у|ей|ею|ам|ами|ах)?",
  "(?:умнич|дочень)(?:к(?:а|и|е|у|ой|ою|ам|ами|ах)|ек)",
  "(?:мастер|сыщик)(?:а|у|ом|е|ы|и|ов|ам|ами|ах)?",
  "сын(?:ок|к(?:а|у|ом|е|и|ов|ам|ами|ах))",
];
const BANNED = new RegExp(`(?<![\\p{L}\\p{M}])(?:${FORMS.join("|")})(?![\\p{L}\\p{M}])`, "iu");
/** «3D» as a word. A colour such as #3d7d4f does not count. */
const THREE_D = /(?<![#0-9A-Za-z])3[Dd](?![0-9A-Za-z])/;
/** The one exception: the exact home-section name «Умницы и умники» (not praise). */
const SECTION_NAME = /умницы и умники/giu;

const PARENT_FILES = [
  "src/home/parents.ts",
  "src/home/gate.ts",
  "src/home/releases.ts",
  "src/games/raskraska/screens/parent.ts",
  "src/games/raskraska/screens/gate.ts",
];

export function bannedHit(text: string): string | undefined {
  // The section name is allowed; a space keeps the surrounding words apart.
  const clean = text.replace(SECTION_NAME, " ");
  return clean.match(BANNED)?.[0] ?? clean.match(THREE_D)?.[0];
}

function skipped(path: string): boolean {
  return path.includes(`${join("src", "games", "sliyanie")}`) || path.includes("lullabies");
}

function parentFile(path: string): boolean {
  return PARENT_FILES.some((file) => path.endsWith(file));
}

/** «rules» and «develops» are shown in «Родителям», not on the child's card. */
function parentField(node: ts.Node): boolean {
  let current: ts.Node | undefined = node.parent;
  while (current) {
    if (
      ts.isPropertyAssignment(current) &&
      ts.isIdentifier(current.name) &&
      (current.name.text === "rules" || current.name.text === "develops")
    ) {
      return true;
    }
    if (ts.isVariableDeclaration(current) && ts.isIdentifier(current.name) && current.name.text === "STAR_RULES") {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function* files(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (skipped(path)) continue;
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(ts|json)$/.test(name) && !name.endsWith(".test.ts")) yield path;
  }
}

function childFacingHits(): string[] {
  const hits: string[] = [];
  for (const path of files("src")) {
    if (parentFile(path)) continue;
    const file = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      path.endsWith(".json") ? ts.ScriptKind.JSON : ts.ScriptKind.TS,
    );
    function visit(node: ts.Node): void {
      if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) && !parentField(node)) {
        const hit = bannedHit(node.text);
        if (hit) {
          const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
          hits.push(`${path}:${line + 1} «${hit}» ${node.text.slice(0, 80)}`);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
  return hits;
}

describe("banned child-facing words", () => {
  it("matches the banned words and their inflections, not a colour or a pen", () => {
    for (const word of ["Молодец!", "молодцом", "«умницей»", "умничек", "мастерами", "сыщика", "сынка", "доченькой", "игра 3D", "это 3d"]) {
      expect(bannedHit(word), word).toBeTruthy();
    }
    for (const word of ["фломастер", "фломастерами", "мастерская", "голубцы", "#3d7d4f", "#6db3d4"]) {
      expect(bannedHit(word), word).toBeUndefined();
    }
  });

  it("allows only the exact section name «Умницы и умники», still bans the praise words", () => {
    for (const text of ["Умницы и умники", "раздел «Умницы и умники»", "УМНИЦЫ И УМНИКИ"]) {
      expect(bannedHit(text), text).toBeUndefined();
    }
    for (const text of ["умница", "умничка", "умницы", "умницей", "умницы и умник", "умница и умники"]) {
      expect(bannedHit(text), text).toBeTruthy();
    }
  });

  it("finds no banned word in child-facing copy (parent screens and fields are allowlisted)", () => {
    expect(childFacingHits()).toEqual([]);
  });

  it("does allowlist the parent screens", () => {
    for (const file of PARENT_FILES) expect(parentFile(join(file))).toBe(true);
    expect(parentFile(join("src/games/domik/index.ts"))).toBe(false);
  });
});
