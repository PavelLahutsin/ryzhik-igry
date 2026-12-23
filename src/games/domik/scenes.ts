/**
 * The full «Домик Рыжика» scenes: lightweight meta joined with each room's art.
 * The game itself loads a room on demand (see meta.ts and index.ts); this
 * assembly is what the tests read, so every scene keeps its complete definition.
 */
import { assembleScene, SCENE_META, type SceneDef } from "./meta";
import { ROOM as DOM } from "./room-dom";
import { ROOM as SAD } from "./room-sad";
import { ROOM as LES } from "./room-les";
import { ROOM as RECHKA } from "./room-rechka";
import { ROOM as DETSKAYA } from "./room-detskaya";
import { ROOM as PLYAZH } from "./room-plyazh";
import { ROOM as DVOR } from "./room-dvor";
import { ROOM as CHERDAK } from "./room-cherdak";
import { ROOM as VERANDA } from "./room-veranda";

export type { PropState, TapKind, PropMeta, PropDef, SceneMeta, SceneDef, RoomProp, RoomArt } from "./meta";
export { PHRASES, allFinds } from "./meta";

const ROOMS = [DOM, SAD, LES, RECHKA, DETSKAYA, PLYAZH, DVOR, CHERDAK, VERANDA];

export const SCENES: SceneDef[] = SCENE_META.map((meta, i) => assembleScene(meta, ROOMS[i]!));
