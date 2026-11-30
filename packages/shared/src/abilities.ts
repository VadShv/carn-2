import type { ClassId } from "./types.js";

export interface Ability {
  id: string;
  name: string;
  cls: ClassId | "all";
  levelReq: number;
  manaCost: number;
  kind: "buff" | "attack" | "defend" | "heal";
  description: string;
}

export const ABILITIES: Ability[] = [
  { id: "power_strike", name: "Мощный удар", cls: "warrior", levelReq: 1, manaCost: 0, kind: "attack", description: "Увеличивает урон на 50% в этом раунде." },
  { id: "shield_block", name: "Щит", cls: "warrior", levelReq: 2, manaCost: 3, kind: "defend", description: "Полный блок одной зоны." },
  { id: "berserk", name: "Берсерк", cls: "warrior", levelReq: 4, manaCost: 5, kind: "buff", description: "+3 сила на 3 раунда." },
  { id: "sneak_attack", name: "Скрытый удар", cls: "rogue", levelReq: 1, manaCost: 0, kind: "attack", description: "Шанс критического удара +20%." },
  { id: "dodge_master", name: "Мастер увертывания", cls: "rogue", levelReq: 2, manaCost: 3, kind: "defend", description: "Увертывание +30% на раунд." },
  { id: "poison_blade", name: "Отравленный клинок", cls: "rogue", levelReq: 4, manaCost: 5, kind: "attack", description: "Урон 2/раунд в течение 3 раундов." },
  { id: "fireball", name: "Огненный шар", cls: "mage", levelReq: 1, manaCost: 4, kind: "attack", description: "Магический урон 8-12." },
  { id: "ice_shield", name: "Ледяной щит", cls: "mage", levelReq: 2, manaCost: 5, kind: "defend", description: "Поглощает 10 урона." },
  { id: "mana_burn", name: "Выжигание маны", cls: "mage", levelReq: 4, manaCost: 3, kind: "attack", description: "Сжигает 5 маны противника." },
  { id: "heal", name: "Лечение", cls: "healer", levelReq: 1, manaCost: 4, kind: "heal", description: "Восстанавливает 10 HP." },
  { id: "bless", name: "Благословение", cls: "healer", levelReq: 2, manaCost: 5, kind: "buff", description: "+2 ко всем статам на 3 раунда." },
  { id: "purify", name: "Очищение", cls: "healer", levelReq: 4, manaCost: 6, kind: "heal", description: "Снимает все негативные эффекты." },
  { id: "meditation", name: "Медитация", cls: "all", levelReq: 3, manaCost: 0, kind: "buff", description: "Восстанавливает 3 маны." },
];

export function abilitiesForClass(cls: ClassId, level: number): Ability[] {
  return ABILITIES.filter((a) => (a.cls === "all" || a.cls === cls) && a.levelReq <= level);
}
