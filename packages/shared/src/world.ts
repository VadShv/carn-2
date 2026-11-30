import type { LocationDef } from "./types.js";

export const LOCATIONS: Record<string, LocationDef> = {
  training_hall: {
    id: "training_hall",
    name: "Тренировочный Зал",
    type: "hall",
    file: "zv1",
    exits: ["castle", "central_hall", "barracks_recruits", "barracks_newbies", "tower_warriors", "tower_veterans", "knight_tower", "tower_heroes", "tower_dark", "tower_light", "basement", "tower_order", "watchtower", "shop"],
  },
  castle: {
    id: "castle",
    name: "Замок",
    type: "hall",
    file: "zv2",
    exits: ["training_hall", "central_hall"],
  },
  central_hall: {
    id: "central_hall",
    name: "Центральный Зал",
    type: "hall",
    file: "zv3",
    exits: ["training_hall", "castle", "shop", "forest"],
  },
  barracks_newbies: {
    id: "barracks_newbies",
    name: "Казарма Новобранцев",
    type: "hall",
    file: "zv4",
    exits: ["training_hall", "barracks_recruits"],
  },
  barracks_recruits: {
    id: "barracks_recruits",
    name: "Казарма Рекрутов",
    type: "hall",
    file: "zv5",
    exits: ["training_hall", "barracks_newbies"],
  },
  tower_warriors: {
    id: "tower_warriors",
    name: "Башня Воинов",
    type: "hall",
    file: "zv6",
    exits: ["training_hall", "tower_veterans"],
  },
  tower_veterans: {
    id: "tower_veterans",
    name: "Башня Ветеранов",
    type: "hall",
    file: "zv7",
    exits: ["training_hall", "tower_warriors"],
  },
  knight_tower: {
    id: "knight_tower",
    name: "Рыцарская Башня",
    type: "hall",
    file: "zv8",
    exits: ["training_hall", "tower_heroes"],
  },
  tower_heroes: {
    id: "tower_heroes",
    name: "Башня Героев",
    type: "hall",
    file: "zv9",
    exits: ["training_hall", "knight_tower"],
  },
  tower_dark: {
    id: "tower_dark",
    name: "Башня Тьмы",
    type: "hall",
    file: "zv10",
    exits: ["training_hall", "basement"],
  },
  tower_light: {
    id: "tower_light",
    name: "Башня Света",
    type: "hall",
    file: "zv11",
    exits: ["training_hall", "tower_order"],
  },
  basement: {
    id: "basement",
    name: "Подвал",
    type: "dungeon",
    file: "zv12",
    exits: ["training_hall", "tower_dark"],
  },
  tower_order: {
    id: "tower_order",
    name: "Башня Порядка",
    type: "hall",
    file: "zv13",
    exits: ["training_hall", "tower_light"],
  },
  watchtower: {
    id: "watchtower",
    name: "Сторожевая Башня",
    type: "hall",
    file: "zv14",
    exits: ["training_hall"],
  },
  shop: {
    id: "shop",
    name: "Государственный магазин",
    type: "shop",
    exits: ["training_hall", "central_hall"],
  },
  forest: {
    id: "forest",
    name: "Тёмный лес",
    type: "resource",
    exits: ["central_hall"],
    gather: { node: "forest", yields: "wood", amount: 2, cooldownSec: 30, label: "Рубить деревья" },
  },
  mine: {
    id: "mine",
    name: "Заброшенная шахта",
    type: "resource",
    exits: ["central_hall"],
    gather: { node: "mine", yields: "ore", amount: 2, cooldownSec: 45, label: "Добывать руду" },
  },
};

export function location(id: string): LocationDef | undefined {
  return LOCATIONS[id];
}

export function canMoveTo(from: string, to: string): boolean {
  const loc = LOCATIONS[from];
  return !!loc && loc.exits.includes(to);
}
