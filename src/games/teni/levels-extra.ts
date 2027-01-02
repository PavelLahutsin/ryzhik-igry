import type { Hide, Spec, TeniLevel } from "./levels";

const flip = (id: string): Spec => ({ id, flip: true });
const turn = (id: string, deg: number): Spec => ({ id, turn: deg });
const hide = (id: string, where: Hide = "bush"): Spec => ({ id, hide: where });

/**
 * Extra winter shadow scenes after the first finale. Each stays at least as
 * hard as the scene before, with only a small step up. The last one has two rounds.
 */
export const EXTRA_LEVELS: TeniLevel[] = [
  {
    id: "t67",
    world: "scene",
    title: "Зимний двор",
    items: [flip("sled"), hide("snowman"), turn("fir", 180), hide("mitten"), "boot@s", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl"],
    more: [{ items: [flip("char:ryzhik"), hide("char:mama"), turn("char:papa", 30), "char:belka", hide("char:ezhik")], decoys: ["teddy"] }],
  },
  {
    id: "t68",
    world: "scene",
    title: "Ёлка во дворе",
    items: [flip("fir"), hide("snowman", "fir"), turn("sled", 90), hide("mitten"), "boot@s", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl"],
    more: [{ items: [hide("char:ezhik", "box"), flip("char:belka"), turn("char:mishka", 180), "char:ryzhik", "char:mama"], decoys: ["teddy", "char:papa"] }],
  },
  {
    id: "t69",
    world: "scene",
    title: "Санки у ёлки",
    items: [flip("sled"), hide("fir", "box"), turn("snowman", 180), "mitten@s", hide("boot"), flip("hat")],
    decoys: ["penguin", "fir2"],
    extra: ["owl"],
    more: [{ items: [flip("char:papa"), hide("char:ryzhik"), turn("char:mama", 30), "char:belka", hide("snowman")], decoys: ["char:mishka", "char:ezhik"] }],
  },
  {
    id: "t70",
    world: "scene",
    title: "Снеговик и санки",
    items: [flip("snowman"), hide("fir", "cloud"), turn("sled", 180), hide("mitten"), "boot", "hat"],
    decoys: ["fir2", "penguin"],
    extra: ["owl"],
    more: [{ items: [flip("char:mishka"), hide("char:ezhik", "box"), turn("char:belka", 180), "char:ryzhik@s", hide("snowman", "fir")], decoys: ["char:papa", "teddy"], extra: ["boot"] }],
  },
  {
    id: "t71",
    world: "scene",
    title: "Снежные прятки",
    items: [flip("sled"), hide("snowman", "fir"), turn("fir", 180), hide("mitten", "cloud"), "boot", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl"],
    more: [{ items: [flip("char:ryzhik"), hide("char:mama", "box"), turn("char:papa", 90), "char:mishka", hide("char:ezhik"), flip("char:belka")], decoys: ["teddy"], extra: ["mitten"] }],
  },
  {
    id: "t72",
    world: "scene",
    title: "Зимняя сказка",
    items: [flip("snowman"), hide("sled", "fir"), turn("fir", 90), hide("hat", "cloud"), flip("mitten"), "boot"],
    decoys: ["fir2", "penguin"],
    extra: ["owl"],
    more: [
      { items: [flip("char:ryzhik"), hide("char:mama"), turn("char:papa", 180), "char:belka", hide("char:mishka", "box"), flip("char:ezhik")], decoys: ["teddy"], extra: ["hat"] },
    ],
  },
];
