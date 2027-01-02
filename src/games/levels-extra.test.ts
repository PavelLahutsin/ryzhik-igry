import { describe, expect, it } from "vitest";
import { EXTRA as TOCHKI_EXTRA } from "./tochki/levels-extra";
import { levels as tochki } from "./tochki/levels";
import { EXTRA_LEVELS as MOZAIKA_EXTRA } from "./mozaika/levels-extra";
import { levels as mozaika } from "./mozaika/levels";
import { EXTRA_LEVELS as PARA_EXTRA, MORE_LEVELS } from "./najdi-paru/levels-extra";
import { levels as para, groupsFor, face } from "./najdi-paru/levels";
import { COUNT_EXTRA, MORE_EXTRA } from "./skolko/levels-extra";
import { SKOLKO_LEVELS } from "./skolko/levels";
import { EXTRA_LEVELS as SORT_EXTRA } from "./sortirovka/levels-extra";
import { levels as sortLevels } from "./sortirovka/levels";
import { EXTRA_LEVELS as TENI_EXTRA } from "./teni/levels-extra";
import { levels as teni, roundsOf, specOf } from "./teni/levels";
import { EXTRA_LEVELS as LAB_EXTRA } from "./labirint/levels-extra";
import { levels as lab } from "./labirint/levels";
import { EXTRA_LEVELS as FORMY_EXTRA } from "./formy/levels-extra";
import { levels as formy } from "./formy/levels";
import { PLANS_EXTRA } from "./stroyka/levels-extra";
import { levels as stroyka } from "./stroyka/levels";
import { FIRST_LETTER_EXTRA } from "./bukvy/first-levels-extra";
import { FIRST_LETTER_LEVELS } from "./bukvy/first-levels";
import { FEED_EXTRA } from "./zveri/feed-extra";
import { FEED_LEVELS, eaterOf } from "./zveri/feed-data";
import { GUESTS_EXTRA } from "./zveri/guests-extra";
import { NEW_LEVELS } from "./zveri/guests-data";
import { judge } from "./teni/logic";
import { doneAll, fits, toPlace } from "./stroyka/logic";
import { createRng } from "../shared/rng";
import "./teni/shapes";

const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);

describe("extra classic levels", () => {
  it("keeps unique ids and appends the new ones after the old lists", () => {
    unique(tochki.map((l) => l.id));
    unique(mozaika.map((l) => l.id));
    unique(para.map((l) => l.id));
    unique(SKOLKO_LEVELS.map((l) => l.id));
    unique(sortLevels.map((l) => l.id));
    unique(teni.map((l) => l.id));
    unique(lab.map((l) => l.id));
    unique(formy.map((l) => l.id));
    unique(stroyka.map((l) => l.id));
    unique(FIRST_LETTER_LEVELS.map((l) => l.id));
    unique(FEED_LEVELS.map((l) => l.id));
    unique(NEW_LEVELS.map((l) => l.id));

    expect(tochki.slice(-6).map((l) => l.id)).toEqual(TOCHKI_EXTRA.map((l) => l.id));
    expect(mozaika.slice(-6).map((l) => l.id)).toEqual(MOZAIKA_EXTRA.map((l) => l.id));
    expect(para.slice(-11).map((l) => l.id)).toEqual([...PARA_EXTRA, ...MORE_LEVELS].map((l) => l.id));
    expect(sortLevels.slice(-6).map((l) => l.id)).toEqual(SORT_EXTRA.map((l) => l.id));
    expect(teni.slice(-6).map((l) => l.id)).toEqual(TENI_EXTRA.map((l) => l.id));
    expect(lab.slice(-11).map((l) => l.id)).toEqual(LAB_EXTRA.map((l) => l.id));
    expect(formy.slice(-6).map((l) => l.id)).toEqual(FORMY_EXTRA.map((l) => l.id));
    expect(stroyka.slice(-6).map((l) => l.id)).toEqual(PLANS_EXTRA.map((l) => l.id));
    expect(FIRST_LETTER_LEVELS.slice(-6).map((l) => l.id)).toEqual(FIRST_LETTER_EXTRA.map((l) => l.id));
    expect(FEED_LEVELS.slice(-4).map((l) => l.id)).toEqual(FEED_EXTRA.map((l) => l.id));
    expect(NEW_LEVELS.slice(-3).map((l) => l.id)).toEqual(GUESTS_EXTRA.map((l) => l.id));
    expect(COUNT_EXTRA).toHaveLength(3);
    expect(MORE_EXTRA).toHaveLength(3);
  });

  it("keeps every new board winnable", () => {
    for (const l of PARA_EXTRA) {
      const groups = groupsFor(l, createRng(3));
      expect(groups.length * groups[0]!.length, l.id).toBe(l.cols * l.rows);
      for (const g of groups) for (const key of g) expect(() => face(key), key).not.toThrow();
    }
    for (const l of TENI_EXTRA) {
      for (const round of roundsOf(l)) {
        const items = round.items.map((s) => specOf(s).id);
        const board = [...items, ...(round.decoys ?? []).map((s) => specOf(s).id)];
        expect(new Set(board).size, l.id).toBe(board.length);
        for (const id of items) expect(judge(id, id, new Set()), `${l.id} ${id}`).toBe("placed");
        for (const x of (round.extra ?? []).map((s) => specOf(s).id)) expect(board, `${l.id} ${x}`).not.toContain(x);
      }
    }
    for (const l of PLANS_EXTRA) {
      const tray = [...l.pieces.filter((s) => !s.fixed), ...l.extra.map((e) => ({ ...e, x: 0, y: 0 }))];
      const filled = l.pieces.map(() => false);
      for (const b of tray) {
        const i = l.pieces.findIndex((s, k) => !filled[k] && !s.fixed && fits(b, s) === "ok");
        if (i >= 0) filled[i] = true;
      }
      expect(doneAll(l.pieces, filled), l.id).toBe(true);
      expect(toPlace(l.pieces), l.id).toBeGreaterThan(0);
    }
    for (const l of FEED_EXTRA) {
      for (const f of l.foods) expect(eaterOf(l, f), `${l.id} ${f}`).toBeTruthy();
      for (const f of l.extra) expect(eaterOf(l, f), `${l.id} extra ${f}`).toBeNull();
    }
    for (const l of FIRST_LETTER_EXTRA) {
      for (const r of l.rounds) {
        expect(r.options).toContain(r.answer);
        expect(r.word[0]).toBe(r.answer);
      }
    }
    for (const l of MORE_EXTRA) for (const [a, b] of l.pairs) expect(a).not.toBe(b);
    for (const l of LAB_EXTRA) expect(l.cols * l.rows).toBe(72);
  });
});
