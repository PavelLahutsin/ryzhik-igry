import { pictures, type Picture, type PictureArt } from "./pictures";

/** Pictures per lazy pack: packs/p01.ts holds r1–r12, p02.ts r13–r24, and so on. */
const PACK_SIZE = 12;

type Pack = Record<string, PictureArt>;

const loaders: Array<() => Promise<{ default: Pack }>> = [
  () => import("./packs/p01"),
  () => import("./packs/p02"),
  () => import("./packs/p03"),
  () => import("./packs/p04"),
  () => import("./packs/p05"),
  () => import("./packs/p06"),
  () => import("./packs/p07"),
  () => import("./packs/p08"),
  () => import("./packs/p09"),
  () => import("./packs/p10"),
  () => import("./packs/p11"),
  () => import("./packs/p12"),
  () => import("./packs/p13"),
  () => import("./packs/p14"),
  () => import("./packs/p15"),
];

const byId = new Map(pictures.map((p) => [p.id, p]));
const packJobs = new Map<number, Promise<Pack>>();
const pictureJobs = new Map<string, Promise<Picture>>();

function pack(index: number): Promise<Pack> {
  let job = packJobs.get(index);
  if (!job) {
    job = loaders[index]!().then((m) => m.default);
    // A failed download must not poison the pack: the next try loads again.
    job.catch(() => packJobs.delete(index));
    packJobs.set(index, job);
  }
  return job;
}

async function load(id: string): Promise<Picture> {
  const meta = byId.get(id);
  if (!meta) throw new Error(`risovalka: unknown picture ${id}`);
  const index = Math.floor((Number(id.slice(1)) - 1) / PACK_SIZE);
  const art = (await pack(index))[id];
  if (!art) throw new Error(`risovalka: picture ${id} is missing from its pack`);
  return { ...meta, strokes: art.strokes, fill: art.fill };
}

/**
 * The full picture (metadata + drawing data). One shared promise per id, so
 * every caller gets the same object and each pack is fetched at most once.
 */
export function loadPicture(id: string): Promise<Picture> {
  let job = pictureJobs.get(id);
  if (!job) {
    job = load(id);
    job.catch(() => pictureJobs.delete(id));
    pictureJobs.set(id, job);
  }
  return job;
}

/** Every picture with its drawing data (for tests and checks). */
export function loadAllPictures(): Promise<Picture[]> {
  return Promise.all(pictures.map((p) => loadPicture(p.id)));
}
