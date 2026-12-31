import type { Hide, Spec, TeniLevel } from "./levels";

const flip = (id: string): Spec => ({ id, flip: true });
const turn = (id: string, deg: number): Spec => ({ id, turn: deg });
const hide = (id: string, where: Hide = "bush"): Spec => ({ id, hide: where });

/**
 * Extra winter shadow scenes after the first finale. Each level is at least as
 * hard as the one before, and the last one is a two-round scene.
 */
export const EXTRA_LEVELS: TeniLevel[] = [
  {
    id: "t67",
    world: "scene",
    title: "Зимний двор",
    items: [flip("sled"), hide("snowman"), turn("fir", 180), hide("mitten"), "boot@s", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl"],
    more: [{ items: [flip("char:ryzhik"), hide("char:mama"), turn("char:papa", 30), "char:belka@s", hide("char:ezhik", "box"), flip("char:mishka")], decoys: ["teddy", hide("snowman", "cloud")], extra: ["hat"] }],
  },
  {
    id: "t68",
    world: "scene",
    title: "Ёлка во дворе",
    items: [flip("fir"), hide("snowman", "fir"), turn("sled", 90), hide("mitten"), "boot@s", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl", "tree"],
    more: [{ items: [hide("char:ezhik", "box"), flip("char:belka"), turn("char:mishka", 180), "char:ryzhik@s", hide("owl"), flip("char:mama")], decoys: ["char:papa", "teddy"], extra: ["mitten"] }],
  },
  {
    id: "t69",
    world: "scene",
    title: "Санки у ёлки",
    items: [flip("sled"), hide("fir", "box"), turn("snowman", 180), "mitten@s", hide("boot"), flip("hat")],
    decoys: ["penguin", "fir2"],
    extra: ["owl", "tree"],
    more: [{ items: [flip("char:papa"), hide("char:ryzhik"), turn("char:mama", 30), "char:belka@s", hide("snowman"), flip("char:ezhik")], decoys: ["char:mishka", hide("mitten", "bush")], extra: ["hat"] }],
  },
  {
    id: "t70",
    world: "scene",
    title: "Праздник у окна",
    items: [flip("snowman"), hide("fir", "cloud"), turn("sled", 180), hide("mitten"), "boot@s", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl", "tree"],
    more: [{ items: [flip("char:mishka"), hide("char:ezhik", "box"), turn("char:belka", 180), "char:ryzhik@s", hide("snowman", "fir"), flip("char:mama")], decoys: ["char:papa", "teddy"], extra: ["boot", "hat"] }],
  },
  {
    id: "t71",
    world: "scene",
    title: "Снежные прятки",
    items: [flip("sled"), hide("snowman", "fir"), turn("fir", 180), hide("mitten", "cloud"), "boot@s", flip("hat")],
    decoys: ["fir2", "penguin"],
    extra: ["owl", "tree"],
    more: [{ items: [flip("char:ryzhik"), hide("char:mama", "box"), turn("char:papa", 90), "char:mishka@s", hide("char:ezhik"), flip("char:belka")], decoys: ["teddy", hide("snowman", "cloud")], extra: ["mitten", "hat"] }],
  },
  {
    id: "t72",
    world: "scene",
    title: "Зимняя сказка",
    items: [flip("snowman"), hide("sled", "fir"), turn("fir", 90), hide("hat", "cloud"), flip("mitten"), "boot@s"],
    decoys: ["fir2", "penguin"],
    extra: ["owl", "tree"],
    more: [
      { items: [flip("char:ryzhik"), hide("char:mama"), turn("char:papa", 180), "char:belka@s", hide("char:mishka", "box"), flip("char:ezhik")], decoys: ["teddy", hide("snowman", "cloud")], extra: ["hat", "boot"] },
    ],
  },
];
