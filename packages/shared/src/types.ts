export type ClassId = "warrior" | "rogue" | "mage" | "healer";
export type Align = "light" | "dark" | "neutral";

export type EquipSlot =
  | "head"
  | "weapon"
  | "shield"
  | "armor"
  | "belt"
  | "ring1"
  | "ring2"
  | "ring3"
  | "boots"
  | "amulet"
  | "cloak"
  | "gloves"
  | "earring"
  | "bracelet"
  | "pants"
  | "shoulder"
  | "stone"
  | "rune"
  | "totem";

export type HitZone = 1 | 2 | 3 | 4;
export const ZONE_NAME: Record<HitZone, "head" | "body" | "waist" | "legs"> = {
  1: "head",
  2: "body",
  3: "waist",
  4: "legs",
};
export const ZONE_LABEL: Record<HitZone, string> = {
  1: "голова",
  2: "корпус",
  3: "пояс",
  4: "ноги",
};

export interface BaseStats {
  sila: number;
  lovkost: number;
  intua: number;
  vinosl: number;
}

export interface StatBonuses extends Partial<BaseStats> {
  hp?: number;
  mp?: number;
  crit?: number;
  uvorot?: number;
  parir?: number;
  antiCrit?: number;
  antiUvorot?: number;
  antiParir?: number;
}

export interface DerivedStats {
  hpAll: number;
  mpAll: number;
  minDmg: number;
  maxDmg: number;
  crit: number;
  antiCrit: number;
  uvorot: number;
  antiUvorot: number;
  parir: number;
  antiParir: number;
  armor: { head: number; body: number; waist: number; legs: number };
}

export interface ItemDef {
  id: string;
  name: string;
  slot?: EquipSlot;
  stackable?: boolean;
  lvl?: number;
  price?: number;
  mass?: number;
  durability?: number;
  req?: Partial<BaseStats>;
  bonuses?: StatBonuses;
  armor?: Partial<Record<"head" | "body" | "waist" | "legs", number>>;
  dmg?: { min: number; max: number };
}

export interface InventoryItem {
  uid: string;
  defId: string;
  slot?: EquipSlot;
  equipped: boolean;
  qty: number;
  enchant: number;
  durability?: number;
}

export interface Character {
  id: string;
  name: string;
  class: ClassId;
  align: Align;
  level: number;
  exp: number;
  base: BaseStats;
  hpNow: number;
  mpNow: number;
  gold: number;
  locationId: string;
}

export interface TurnAction {
  attackZone: HitZone;
  blockZones: HitZone[];
  priems: string[];
}

export interface Combatant {
  id: string;
  name: string;
  team: number;
  isBot: boolean;
  base: BaseStats;
  derived: DerivedStats;
  hpNow: number;
  hpAll: number;
  mpNow: number;
  mpAll: number;
  action: TurnAction | null;
  alive: boolean;
}

export type LogKind =
  | "hit"
  | "block"
  | "parir"
  | "dodge"
  | "crit"
  | "miss"
  | "dead"
  | "turn"
  | "end";

export interface CombatLogEntry {
  round: number;
  kind: LogKind;
  attacker?: string;
  defender?: string;
  zone?: HitZone;
  dmg?: number;
  msg: string;
}

export interface BattleState {
  id: string;
  round: number;
  teamWin: number;
  finished: boolean;
  combatants: Combatant[];
  log: CombatLogEntry[];
}

export interface LocationDef {
  id: string;
  name: string;
  type: "square" | "hall" | "shop" | "dungeon" | "resource";
  file?: string;
  exits: string[];
  gather?: { node: string; yields: string; amount: number; cooldownSec: number; label: string };
}

export interface ResourceDef {
  id: string;
  name: string;
  stackable: true;
}

export interface CraftRecipe {
  id: string;
  result: string;
  resultQty: number;
  inputs: { defId: string; qty: number }[];
  label: string;
}
