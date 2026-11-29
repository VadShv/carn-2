import type { Character, CombatLogEntry, HitZone, InventoryItem } from "./types.js";

export interface PlayerView {
  id: string;
  name: string;
  level: number;
  class: string;
  align: string;
  hpNow: number;
  hpAll: number;
  locationId: string;
}

export interface CombatantView {
  id: string;
  name: string;
  team: number;
  isBot: boolean;
  hpNow: number;
  hpAll: number;
  alive: boolean;
  action: { attackZone: HitZone; blockZones: HitZone[] } | null;
}

export interface BattleView {
  id: string;
  round: number;
  teamWin: number;
  finished: boolean;
  youId: string;
  combatants: CombatantView[];
}

export type ClientMessage =
  | { t: "move"; to: string }
  | { t: "gather" }
  | { t: "equip"; uid: string }
  | { t: "unequip"; uid: string }
  | { t: "buy"; defId: string }
  | { t: "sell"; uid: string }
  | { t: "craft"; recipeId: string }
  | { t: "chat"; text: string }
  | { t: "who" }
  | { t: "challenge"; targetId: string }
  | { t: "accept"; challengeId: string }
  | { t: "decline"; challengeId: string }
  | { t: "botFight" }
  | { t: "battleAction"; attackZone: HitZone; blockZones: HitZone[]; priems: string[] }
  | { t: "battleLeave" };

export type ServerMessage =
  | { t: "hello"; character: Character; inventory: InventoryItem[]; location: string; online: PlayerView[]; gatherCooldowns: { node: string; until: number }[] }
  | { t: "character"; character: Character }
  | { t: "inventory"; inventory: InventoryItem[] }
  | { t: "location"; location: string; online: PlayerView[] }
  | { t: "gatherResult"; yields: string; amount: number; until: number }
  | { t: "cooldowns"; cooldowns: { node: string; until: number }[] }
  | { t: "chat"; author: string; text: string; at: number }
  | { t: "online"; players: PlayerView[] }
  | { t: "challenged"; challengeId: string; by: PlayerView }
  | { t: "challengeResolved"; accepted: boolean }
  | { t: "battleStart"; battle: BattleView }
  | { t: "battleUpdate"; battle: BattleView; log: CombatLogEntry[] }
  | { t: "battleEnd"; teamWin: number; expGain: number; character: Character }
  | { t: "error"; msg: string };
