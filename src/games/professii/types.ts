import type { LevelInfo } from "../../shared/levelgame";
import type { ListLine, Step, Thing } from "./logic";

export type SceneId = "zayka" | "kotik" | "mishka" | "house-fire" | "cat-tree" | "forest-fire";

type Base = LevelInfo & { world: string; voice: string; done: string; icon: string };
export type GuidedLevel = Base & { kind: "steps"; scene: SceneId; tools: string[]; steps: Step[]; start?: string[]; mood?: string };
export type ShopLevel = Base & { kind: "shop"; list: ListLine[]; shelf: string[] };
export type SafetyLevel = Base & { kind: "safety"; room: "kitchen" | "room"; things: Thing[] };
export type Scenario = GuidedLevel | ShopLevel | SafetyLevel;
