import type { LocationDef } from "./types.js";

export const LOCATIONS: Record<string, LocationDef> = {
  cp: {
    id: "cp",
    name: "Центральная площадь",
    type: "square",
    file: "zv1",
    exits: ["hall_warriors", "hall_mages", "shop", "forest", "mine", "arena"],
  },
  hall_warriors: {
    id: "hall_warriors",
    name: "Зал воинов",
    type: "hall",
    file: "zv2",
    exits: ["cp", "arena"],
  },
  hall_mages: {
    id: "hall_mages",
    name: "Зал магов",
    type: "hall",
    file: "zv3",
    exits: ["cp"],
  },
  shop: {
    id: "shop",
    name: "Государственный магазин",
    type: "shop",
    exits: ["cp"],
  },
  arena: {
    id: "arena",
    name: "Арена хаотичных боёв",
    type: "hall",
    file: "zv4",
    exits: ["cp", "hall_warriors"],
  },
  forest: {
    id: "forest",
    name: "Тёмный лес",
    type: "resource",
    exits: ["cp"],
    gather: { node: "forest", yields: "wood", amount: 2, cooldownSec: 30, label: "Рубить деревья" },
  },
  mine: {
    id: "mine",
    name: "Заброшенная шахта",
    type: "resource",
    exits: ["cp"],
    gather: { node: "mine", yields: "ore", amount: 2, cooldownSec: 45, label: "Добывать руду" },
  },
  dungeon_entrance: {
    id: "dungeon_entrance",
    name: "Вход в подземелье",
    type: "dungeon",
    exits: ["cp"],
  },
};

export function location(id: string): LocationDef | undefined {
  return LOCATIONS[id];
}

export function canMoveTo(from: string, to: string): boolean {
  const loc = LOCATIONS[from];
  return !!loc && loc.exits.includes(to);
}
