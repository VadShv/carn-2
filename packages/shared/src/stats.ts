import type { BaseStats, Character, ClassId, DerivedStats, InventoryItem, StatBonuses } from "./types.js";
import { ITEM_DEFS } from "./items.js";

export const CLASS_BASE: Record<ClassId, BaseStats> = {
  warrior: { sila: 8, lovkost: 4, intua: 3, vinosl: 8 },
  rogue: { sila: 5, lovkost: 8, intua: 4, vinosl: 5 },
  mage: { sila: 3, lovkost: 4, intua: 9, vinosl: 4 },
  healer: { sila: 3, lovkost: 4, intua: 7, vinosl: 6 },
};

export const CLASS_LABEL: Record<ClassId, string> = {
  warrior: "Воин",
  rogue: "Разбойник",
  mage: "Маг",
  healer: "Жрец",
};

const EXP_TABLE: number[] = [
  0, 200, 600, 1350, 2350, 3600, 5200, 7100, 9300, 11800,
  14600, 17700, 21100, 24800, 28800, 33100, 37700, 42600, 47800, 53300,
  59100, 65200, 71600, 78300, 85300, 92600, 100200, 108100, 116300, 124800,
];

export function expForLevel(level: number): number {
  if (level <= 0) return 0;
  if (level < EXP_TABLE.length) return EXP_TABLE[level];
  return EXP_TABLE[EXP_TABLE.length - 1] + (level - EXP_TABLE.length + 1) * 9000;
}

export function levelFromExp(exp: number): { level: number; expInto: number; expNeeded: number } {
  let level = 1;
  let need = expForLevel(level);
  while (exp >= need) {
    exp -= need;
    level += 1;
    need = expForLevel(level);
  }
  return { level, expInto: exp, expNeeded: need };
}

function equippedItems(items: InventoryItem[]): InventoryItem[] {
  return items.filter((i) => i.equipped);
}

function sumBonuses(items: InventoryItem[]): StatBonuses {
  const out: StatBonuses = {};
  for (const inv of equippedItems(items)) {
    const def = ITEM_DEFS[inv.defId];
    if (!def || !def.bonuses) continue;
    for (const [k, v] of Object.entries(def.bonuses)) {
      (out as Record<string, number>)[k] = ((out as Record<string, number>)[k] ?? 0) + (v as number);
    }
  }
  return out;
}

function weaponDamage(items: InventoryItem[]): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const inv of equippedItems(items)) {
    const def = ITEM_DEFS[inv.defId];
    if (!def || !def.dmg) continue;
    min += def.dmg.min;
    max += def.dmg.max;
  }
  if (max === 0) max = 1;
  return { min, max };
}

function armorByZone(items: InventoryItem[]): DerivedStats["armor"] {
  const armor: DerivedStats["armor"] = { head: 0, body: 0, waist: 0, legs: 0 };
  for (const inv of equippedItems(items)) {
    const def = ITEM_DEFS[inv.defId];
    if (!def || !def.armor) continue;
    for (const [k, v] of Object.entries(def.armor)) {
      (armor as Record<string, number>)[k] += v as number;
    }
  }
  return armor;
}

export function deriveStats(base: BaseStats, level: number, items: InventoryItem[]): DerivedStats {
  const b = sumBonuses(items);
  const s = (k: keyof BaseStats) => base[k] + (b[k] ?? 0);
  const sila = s("sila");
  const lovkost = s("lovkost");
  const intua = s("intua");
  const vinosl = s("vinosl");

  const wd = weaponDamage(items);
  const minDmg = Math.floor(sila / 2) + wd.min;
  const maxDmg = sila + wd.max;

  return {
    hpAll: 10 + vinosl * 5 + level * 10 + (b.hp ?? 0),
    mpAll: 10 + intua * 3 + level * 5 + (b.mp ?? 0),
    minDmg: Math.max(1, minDmg),
    maxDmg: Math.max(minDmg + 1, maxDmg),
    crit: clamp01(0.05 + intua * 0.005 + (b.crit ?? 0)),
    antiCrit: clamp01(intua * 0.003 + (b.antiCrit ?? 0)),
    uvorot: clamp01(0.03 + lovkost * 0.005 + (b.uvorot ?? 0)),
    antiUvorot: clamp01(lovkost * 0.003 + (b.antiUvorot ?? 0)),
    parir: clamp01(0.05 + lovkost * 0.004 + (b.parir ?? 0)),
    antiParir: clamp01(lovkost * 0.003 + (b.antiParir ?? 0)),
    armor: armorByZone(items),
  };
}

export function hpAll(base: BaseStats, level: number, items: InventoryItem[]): number {
  return deriveStats(base, level, items).hpAll;
}

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export function startingCharacter(
  id: string,
  name: string,
  cls: ClassId,
  align: Character["align"],
): Character {
  const base = { ...CLASS_BASE[cls] };
  const d = deriveStats(base, 1, []);
  return {
    id,
    name,
    class: cls,
    align,
    level: 1,
    exp: 0,
    base,
    hpNow: d.hpAll,
    mpNow: d.mpAll,
    gold: 100,
    locationId: "training_hall",
  };
}
