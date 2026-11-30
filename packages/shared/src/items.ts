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
  ring3: "Кольцо III",
  boots: "Сапоги",
  amulet: "Ожерелье",
  cloak: "Плащ",
  gloves: "Перчатки",
  earring: "Серьги",
  bracelet: "Браслет",
  pants: "Штаны",
  shoulder: "Наплечники",
  stone: "Камень",
  rune: "Руны",
  totem: "Тотем",
};

export const ITEM_DEFS: Record<string, ItemDef> = {
  fist: { id: "fist", name: "Кулаки", slot: "weapon", dmg: { min: 1, max: 2 } },

  knife: { id: "knife", name: "Кастет Уличного Бойца", slot: "weapon", lvl: 1, price: 5, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, dmg: { min: 2, max: 4 } },
  sword: { id: "sword", name: "Меч Новобранца", slot: "weapon", lvl: 2, price: 180, mass: 2, durability: 100, req: { sila: 2, lovkost: 1, intua: 1, vinosl: 1 }, dmg: { min: 4, max: 9 } },
  axe: { id: "axe", name: "Секира Новобранца", slot: "weapon", lvl: 3, price: 320, mass: 3, durability: 100, req: { sila: 3, lovkost: 1, intua: 1, vinosl: 1 }, dmg: { min: 5, max: 13 }, bonuses: { sila: 1 } },
  staff: { id: "staff", name: "Посох Новобранца", slot: "weapon", lvl: 1, price: 120, mass: 2, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, dmg: { min: 1, max: 4 }, bonuses: { intua: 2, mp: 10 } },

  cap: { id: "cap", name: "Кожаный Шлем", slot: "head", lvl: 1, price: 40, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { head: 2 } },
  helm: { id: "helm", name: "Стальной Шлем", slot: "head", lvl: 3, price: 200, mass: 2, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 2 }, armor: { head: 5 }, bonuses: { vinosl: 1 } },
  leather: { id: "leather", name: "Кольчуга Новобранца", slot: "armor", lvl: 1, price: 6, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { hp: 5, vinosl: 5 } },
  plate: { id: "plate", name: "Латы", slot: "armor", lvl: 3, price: 360, mass: 4, durability: 100, req: { sila: 3, lovkost: 1, intua: 1, vinosl: 3 }, armor: { body: 7, waist: 5, legs: 3 }, bonuses: { vinosl: 2 } },
  shield_w: { id: "shield_w", name: "Деревянный Щит", slot: "shield", lvl: 1, price: 60, mass: 2, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { body: 2 }, bonuses: { parir: 0.05 } },
  boots_l: { id: "boots_l", name: "Кожаные Сапоги", slot: "boots", lvl: 1, price: 50, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { legs: 2 }, bonuses: { uvorot: 0.03 } },
  belt_l: { id: "belt_l", name: "Кожаный Пояс", slot: "belt", lvl: 1, price: 40, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { waist: 1 } },
  ring_str: { id: "ring_str", name: "Кольцо Силы", slot: "ring1", lvl: 2, price: 150, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { sila: 2 } },
  amulet_hp: { id: "amulet_hp", name: "Амулет Здоровья", slot: "amulet", lvl: 2, price: 150, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { hp: 20 } },

  gloves_l: { id: "gloves_l", name: "Перчатки Новобранца", slot: "gloves", lvl: 1, price: 35, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { body: 1 }, bonuses: { lovkost: 1 } },
  shoes_l: { id: "shoes_l", name: "Сапоги Новобранца", slot: "boots", lvl: 1, price: 45, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { legs: 2 } },
  earring_l: { id: "earring_l", name: "Серьги Новобранца", slot: "earring", lvl: 1, price: 60, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { intua: 1 } },
  bracelet_l: { id: "bracelet_l", name: "Браслет Новобранца", slot: "bracelet", lvl: 1, price: 70, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { vinosl: 1 } },
  pants_l: { id: "pants_l", name: "Штаны Новобранца", slot: "pants", lvl: 1, price: 50, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { legs: 2, waist: 1 } },
  shoulder_l: { id: "shoulder_l", name: "Наплечники Новобранца", slot: "shoulder", lvl: 1, price: 55, mass: 1, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, armor: { body: 2 } },
  ring2_str: { id: "ring2_str", name: "Кольцо Ловкости", slot: "ring2", lvl: 2, price: 150, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { lovkost: 2 } },
  ring3_str: { id: "ring3_str", name: "Кольцо Интуиции", slot: "ring3", lvl: 2, price: 150, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { intua: 2 } },
  stone_fire: { id: "stone_fire", name: "Камень Огня", slot: "stone", lvl: 1, price: 100, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { sila: 1 } },
  stone_water: { id: "stone_water", name: "Камень Воды", slot: "stone", lvl: 1, price: 100, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { intua: 1 } },
  rune_str: { id: "rune_str", name: "Руна Силы", slot: "rune", lvl: 2, price: 200, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { sila: 2 } },
  rune_hp: { id: "rune_hp", name: "Руна Жизни", slot: "rune", lvl: 2, price: 200, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { hp: 10 } },
  totem_life: { id: "totem_life", name: "Тотем Жизни", slot: "totem", lvl: 3, price: 300, mass: 0, durability: 100, req: { sila: 1, lovkost: 1, intua: 1, vinosl: 1 }, bonuses: { hp: 15 } },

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
