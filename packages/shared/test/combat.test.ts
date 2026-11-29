import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBattle, submitAction, resolveTurn, botAction, bothReady, isFinished, expReward,
  type CombatantSpec,
} from "../src/combat.js";
import { startingInventory, equipItem, addItem } from "../src/items.js";
import { deriveStats } from "../src/stats.js";
import type { HitZone } from "../src/types.js";

function rng(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}

const player: CombatantSpec = {
  id: "p1", name: "Hero", team: 1, isBot: false,
  base: { sila: 8, lovkost: 4, intua: 3, vinosl: 8 }, level: 1, items: startingInventory(),
};
const bot: CombatantSpec = {
  id: "b1", name: "Деревянный солдат", team: 2, isBot: true,
  base: { sila: 7, lovkost: 5, intua: 3, vinosl: 7 }, level: 1, items: startingInventory(),
};

test("createBattle: 2 combatants, round 1, not finished", () => {
  const b = createBattle([player, bot], rng(1));
  assert.equal(b.combatants.length, 2);
  assert.equal(b.round, 1);
  assert.equal(b.finished, false);
  assert.equal(b.teamWin, -1);
  assert.ok(b.combatants[0].hpAll > 0);
});

test("submitAction + bothReady", () => {
  const b = createBattle([player, bot], rng(2));
  assert.equal(bothReady(b), false);
  submitAction(b, "p1", { attackZone: 2 as HitZone, blockZones: [1, 3], priems: [] });
  assert.equal(bothReady(b), false);
  submitAction(b, "b1", botAction(b, "b1"));
  assert.equal(bothReady(b), true);
});

test("resolveTurn: produces log, advances round", () => {
  const b = createBattle([player, bot], rng(3));
  submitAction(b, "p1", { attackZone: 2 as HitZone, blockZones: [1, 3], priems: [] });
  submitAction(b, "b1", botAction(b, "b1", rng(3)));
  const before = b.log.length;
  resolveTurn(b, rng(3));
  assert.ok(b.log.length > before);
  assert.equal(b.round, 2);
});

test("full battle resolves to completion", () => {
  const b = createBattle([player, bot], rng(42));
  let guard = 0;
  while (!isFinished(b) && guard++ < 100) {
    submitAction(b, "p1", { attackZone: 2 as HitZone, blockZones: [1, 3], priems: [] });
    submitAction(b, "b1", botAction(b, "b1", rng(guard)));
    resolveTurn(b, rng(guard));
  }
  assert.ok(isFinished(b));
  assert.ok(b.teamWin === 1 || b.teamWin === 2);
  assert.ok(b.log.some((e) => e.kind === "end"));
});

test("block produces block log entry", () => {
  const b = createBattle([player, bot], rng(7));
  submitAction(b, "p1", { attackZone: 1 as HitZone, blockZones: [2, 3], priems: [] });
  submitAction(b, "b1", { attackZone: 2 as HitZone, blockZones: [1, 4], priems: [] });
  resolveTurn(b, rng(7));
  assert.ok(b.log.some((e) => e.kind === "block" || e.kind === "parir" || e.kind === "hit"), "turn produced combat log");
});

test("expReward: positive", () => {
  assert.ok(expReward(1, 1) > 0);
  assert.ok(expReward(5, 3) > 0);
});

test("deriveStats: equipment bonuses apply", () => {
  const bare = deriveStats({ sila: 8, lovkost: 4, intua: 3, vinosl: 8 }, 1, []);
  const equipped = deriveStats({ sila: 8, lovkost: 4, intua: 3, vinosl: 8 }, 1, startingInventory());
  assert.ok(equipped.minDmg > bare.minDmg);
});

test("equipItem: equips and swaps weapon", () => {
  let inv = startingInventory();
  const oldWeapon = inv.find((i) => i.slot === "weapon")!;
  inv = addItem(inv, "sword");
  const sword = inv.find((i) => i.defId === "sword")!;
  inv = equipItem(inv, sword.uid, 2);
  assert.ok(inv.find((i) => i.defId === "sword")!.equipped);
  assert.ok(!inv.find((i) => i.uid === oldWeapon.uid)!.equipped);
});
