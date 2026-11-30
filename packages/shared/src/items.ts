import type { EquipSlot, InventoryItem, ItemDef } from "./types.js";
import { uid } from "./util.js";

export const EQUIP_SLOTS: EquipSlot[] = [
  "head",
  "weapon",
  "shield",
  "armor",
  "belt",
  "ring1",
  "ring2",
  "boots",
  "amulet",
  "cloak",
];

export const SLOT_LABEL: Record<EquipSlot, string> = {
  head: "Шлем",
  weapon: "Оружие",
  shield: "Щит",
  armor: "Броня",
  belt: "Пояс",
  ring1: "Кольцо I",
  ring2: "Кольцо II",
  boots: "Сапоги",
  amulet: "Амулет",
  cloak: "Плащ",
};

export const ITEM_DEFS: Record<string, ItemDef> = {
  fist: { id: "fist", name: "Кулаки", slot: "weapon", dmg: { min: 1, max: 2 } },

  knife: { id: "knife", name: "Нож", slot: "weapon", lvl: 1, price: 50, mass: 1, durability: 100, req: { sila: 1, lovkost: 1 }, dmg: { min: 2, max: 5 }, bonuses: { crit: 0.03 } },
  sword: { id: "sword", name: "Меч", slot: "weapon", lvl: 2, price: 180, mass: 2, durability: 100, req: { sila: 2 }, dmg: { min: 4, max: 9 } },
  axe: { id: "axe", name: "Топор", slot: "weapon", lvl: 3, price: 320, mass: 3, durability: 100, req: { sila: 3 }, dmg: { min: 5, max: 13 }, bonuses: { sila: 1 } },
  staff: { id: "staff", name: "Посох", slot: "weapon", lvl: 1, price: 120, mass: 2, durability: 100, req: { intua: 1 }, dmg: { min: 1, max: 4 }, bonuses: { intua: 2, mp: 10 } },

  cap: { id: "cap", name: "Кожаный шлем", slot: "head", lvl: 1, price: 40, mass: 1, durability: 100, req: { vinosl: 1 }, armor: { head: 2 } },
  helm: { id: "helm", name: "Стальной шлем", slot: "head", lvl: 3, price: 200, mass: 2, durability: 100, req: { sila: 1, vinosl: 2 }, armor: { head: 5 }, bonuses: { vinosl: 1 } },
  leather: { id: "leather", name: "Кожаная броня", slot: "armor", lvl: 1, price: 80, mass: 2, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { body: 3, waist: 2 }, bonuses: { hp: 5, vinosl: 1 } },
  plate: { id: "plate", name: "Латы", slot: "armor", lvl: 3, price: 360, mass: 4, durability: 100, req: { sila: 3, vinosl: 3 }, armor: { body: 7, waist: 5, legs: 3 }, bonuses: { vinosl: 2 } },
  shield_w: { id: "shield_w", name: "Деревянный щит", slot: "shield", lvl: 1, price: 60, mass: 2, durability: 100, req: { vinosl: 1 }, armor: { body: 2 }, bonuses: { parir: 0.05 } },
  boots_l: { id: "boots_l", name: "Кожаные сапоги", slot: "boots", lvl: 1, price: 50, mass: 1, durability: 100, req: { vinosl: 1 }, armor: { legs: 2 }, bonuses: { uvorot: 0.03 } },
  belt_l: { id: "belt_l", name: "Кожаный пояс", slot: "belt", lvl: 1, price: 40, mass: 1, durability: 100, armor: { waist: 1 } },
  ring_str: { id: "ring_str", name: "Кольцо силы", slot: "ring1", lvl: 2, price: 150, mass: 0, durability: 100, bonuses: { sila: 2 } },
  amulet_hp: { id: "amulet_hp", name: "Амулет здоровья", slot: "amulet", lvl: 2, price: 150, mass: 0, durability: 100, bonuses: { hp: 20 } },

  hp_pot: { id: "hp_pot", name: "Лечебное зелье", stackable: true, lvl: 1, price: 25, mass: 0 },
  mp_pot: { id: "mp_pot", name: "Зелье маны", stackable: true, lvl: 1, price: 25, mass: 0 },

  wood: { id: "wood", name: "Древесина", stackable: true, price: 5, mass: 1 },
  ore: { id: "ore", name: "Руда", stackable: true, price: 8, mass: 1 },
  leather_h: { id: "leather_h", name: "Шкура", stackable: true, price: 10, mass: 1 },
  ingot: { id: "ingot", name: "Слиток стали", stackable: true, price: 30, mass: 1 },
};

for (const def of Object.values(ITEM_DEFS)) {
  if (def.mass === undefined) def.mass = def.stackable ? 0 : 1;
  if (def.durability === undefined && def.slot) def.durability = 100;
}

export function itemDef(defId: string): ItemDef | undefined {
  return ITEM_DEFS[defId];
}

export function canEquip(inv: InventoryItem, level: number): boolean {
  const def = ITEM_DEFS[inv.defId];
  if (!def || !def.slot) return false;
  if (def.lvl && level < def.lvl) return false;
  return true;
}

export function slotOccupied(items: InventoryItem[], slot: EquipSlot): InventoryItem | undefined {
  return items.find((i) => i.equipped && i.slot === slot);
}

export function equipItem(items: InventoryItem[], uid: string, level: number): InventoryItem[] {
  const next = items.map((i) => ({ ...i }));
  const target = next.find((i) => i.uid === uid);
  if (!target || !canEquip(target, level)) return items;
  const def = ITEM_DEFS[target.defId];
  if (!def || !def.slot) return items;
  for (const i of next) {
    if (i.slot === def.slot && i.equipped) i.equipped = false;
  }
  target.equipped = true;
  target.slot = def.slot;
  return next;
}

export function unequipItem(items: InventoryItem[], uid: string): InventoryItem[] {
  const next = items.map((i) => ({ ...i }));
  const target = next.find((i) => i.uid === uid);
  if (!target) return items;
  target.equipped = false;
  return next;
}

export function addItem(items: InventoryItem[], defId: string, qty = 1): InventoryItem[] {
  const def = ITEM_DEFS[defId];
  if (!def) return items;
  const next = items.map((i) => ({ ...i }));
  if (def.stackable) {
    const exist = next.find((i) => i.defId === defId);
    if (exist) {
      exist.qty += qty;
      return next;
    }
  }
  next.push({ uid: uid(), defId, equipped: false, qty, enchant: 0 });
  return next;
}

export function removeItem(items: InventoryItem[], defId: string, qty = 1): InventoryItem[] {
  const next = items.map((i) => ({ ...i }));
  const exist = next.find((i) => i.defId === defId);
  if (!exist) return items;
  exist.qty -= qty;
  if (exist.qty <= 0 && !exist.equipped) {
    return next.filter((i) => i.uid !== exist.uid);
  }
  return next;
}

export function startingInventory(): InventoryItem[] {
  return [
    { uid: uid(), defId: "knife", slot: "weapon", equipped: true, qty: 1, enchant: 0 },
    { uid: uid(), defId: "cap", slot: "head", equipped: true, qty: 1, enchant: 0 },
    { uid: uid(), defId: "leather", slot: "armor", equipped: true, qty: 1, enchant: 0 },
    { uid: uid(), defId: "hp_pot", equipped: false, qty: 3, enchant: 0 },
  ];
}
