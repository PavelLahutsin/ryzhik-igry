/**
 * v29: «Домик Рыжика» draws its props as soft hand-painted pictures (transparent
 * webp, cropped to the object, ≤ 40 KB each). A picture may be missing for some
 * state; then the room's old svg is used (`null`). The per-room choice of
 * picture lives in room-<id>.ts; this file only resolves the bundled addresses.
 */
import type { PropState } from "./meta";
import { ART } from "../../shared/art";

const files = import.meta.glob<string>("./assets/*.webp", { eager: true, import: "default" });
const URL_OF: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) URL_OF[path.split("/").pop()!.replace(/\.webp$/, "")] = url;

type Opts = { pos?: "top" | "bottom"; css?: string };

export function pic(id: string, o: Opts = {}): string {
  const url = URL_OF[id] ?? ART[id];
  if (!url) throw new Error(`Нет картинки домика ${id}`);
  const pos = o.pos === "top" ? "50% 0%" : "50% 100%";
  return `<img class="art-img" src="${url}" alt="" draggable="false" decoding="async" style="object-position:${pos};${o.css ?? ""}">`;
}

export type Fn = (s: PropState) => string | null;
export const one = (id: string, o?: Opts): Fn => () => pic(id, o);
