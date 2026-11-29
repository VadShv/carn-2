import type { CraftRecipe, InventoryItem } from "./types.js";
import { addItem, removeItem } from "./items.js";

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: "craft_sword",
    result: "sword",
    resultQty: 1,
    inputs: [
      { defId: "ore", qty: 3 },
      { defId: "wood", qty: 1 },
    ],
    label: "Выковать меч",
  },
  {
    id: "craft_ingot",
    result: "ingot",
    resultQty: 1,
    inputs: [{ defId: "ore", qty: 5 }],
    label: "Выплавить слиток стали",
  },
  {
    id: "craft_helm",
    result: "helm",
    resultQty: 1,
    inputs: [
      { defId: "ingot", qty: 2 },
      { defId: "leather_h", qty: 1 },
    ],
    label: "Выковать стальной шлем",
  },
];

export function canCraft(items: InventoryItem[], recipe: CraftRecipe): boolean {
  return recipe.inputs.every((inp) => {
    const have = items.find((i) => i.defId === inp.defId)?.qty ?? 0;
    return have >= inp.qty;
  });
}

export function craft(items: InventoryItem[], recipe: CraftRecipe): InventoryItem[] {
  if (!canCraft(items, recipe)) return items;
  let next = items;
  for (const inp of recipe.inputs) {
    next = removeItem(next, inp.defId, inp.qty);
  }
  next = addItem(next, recipe.result, recipe.resultQty);
  return next;
}

export function gatherResult(items: InventoryItem[], yields: string, amount: number): InventoryItem[] {
  return addItem(items, yields, amount);
}

export function cooldownRemaining(lastAtMs: number, cooldownSec: number, nowMs: number): number {
  const remain = lastAtMs + cooldownSec * 1000 - nowMs;
  return Math.max(0, remain);
}
