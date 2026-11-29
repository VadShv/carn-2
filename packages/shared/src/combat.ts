import type {
  BattleState,
  Combatant,
  CombatLogEntry,
  HitZone,
  InventoryItem,
  TurnAction,
} from "./types.js";
import { ZONE_LABEL, ZONE_NAME } from "./types.js";
import { deriveStats } from "./stats.js";
import { uid } from "./util.js";

export interface CombatantSpec {
  id: string;
  name: string;
  team: number;
  isBot: boolean;
  base: Combatant["base"];
  level: number;
  items: InventoryItem[];
  hpNow?: number;
  mpNow?: number;
}

export type Rng = () => number;

function randInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function createBattle(specs: CombatantSpec[], rng: Rng = Math.random): BattleState {
  const combatants: Combatant[] = specs.map((s) => {
    const derived = deriveStats(s.base, s.level, s.items);
    const hpAll = derived.hpAll;
    const mpAll = derived.mpAll;
    return {
      id: s.id,
      name: s.name,
      team: s.team,
      isBot: s.isBot,
      base: s.base,
      derived,
      hpAll,
      mpAll,
      hpNow: s.hpNow ?? hpAll,
      mpNow: s.mpNow ?? mpAll,
      action: null,
      alive: true,
    };
  });
  return {
    id: uid(),
    round: 1,
    teamWin: -1,
    finished: false,
    combatants,
    log: [],
  };
}

export function submitAction(state: BattleState, id: string, action: TurnAction): BattleState {
  if (state.finished) return state;
  const c = state.combatants.find((x) => x.id === id);
  if (!c || !c.alive) return state;
  const blocks = action.blockZones.slice(0, 2);
  c.action = { attackZone: action.attackZone, blockZones: blocks, priems: action.priems };
  return state;
}

export function bothReady(state: BattleState): boolean {
  const alive = state.combatants.filter((c) => c.alive);
  return alive.every((c) => c.action !== null) && alive.length >= 2;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function attack(
  rng: Rng,
  round: number,
  att: Combatant,
  def: Combatant,
): CombatLogEntry[] {
  if (!att.action || def.hpNow <= 0) return [];
  const logs: CombatLogEntry[] = [];
  const zone = att.action.attackZone;

  const dodgeChance = clamp(def.derived.uvorot - att.derived.antiUvorot, 0, 0.75);
  if (rng() < dodgeChance) {
    def.hpNow = Math.max(0, def.hpNow);
    logs.push({ round, kind: "dodge", attacker: att.name, defender: def.name, zone, msg: `${def.name} уклонился от удара ${att.name}.` });
    return logs;
  }

  let base = randInt(rng, att.derived.minDmg, att.derived.maxDmg);

  const critChance = clamp(att.derived.crit - def.derived.antiCrit, 0, 0.85);
  const isCrit = rng() < critChance;
  if (isCrit) base *= 2;

  const blocked = att.action.blockZones.length > 0 && def.action?.blockZones.includes(zone);

  if (blocked && !isCrit) {
    const parirChance = clamp(def.derived.parir - att.derived.antiParir, 0, 0.7);
    if (rng() < parirChance) {
      logs.push({ round, kind: "parir", attacker: att.name, defender: def.name, zone, dmg: 0, msg: `${def.name} парировал удар ${att.name} в ${ZONE_LABEL[zone]}.` });
      return logs;
    }
    base = Math.floor(base * 0.25);
    logs.push({ round, kind: "block", attacker: att.name, defender: def.name, zone, msg: `${att.name} ударил в ${ZONE_LABEL[zone]}, но ${def.name} заблокировал.` });
  }

  const armor = def.derived.armor[ZONE_NAME[zone]] ?? 0;
  let dmg = Math.max(0, base - armor);
  if (isCrit && dmg > 0) {
    logs.push({ round, kind: "crit", attacker: att.name, defender: def.name, zone, dmg, msg: `КРИТ! ${att.name} → ${def.name} в ${ZONE_LABEL[zone]}: ${dmg}.` });
  } else if (dmg > 0) {
    logs.push({ round, kind: "hit", attacker: att.name, defender: def.name, zone, dmg, msg: `${att.name} → ${def.name} в ${ZONE_LABEL[zone]}: ${dmg}.` });
  } else {
    logs.push({ round, kind: "miss", attacker: att.name, defender: def.name, zone, dmg: 0, msg: `${att.name} → ${def.name}: броня поглотила удар.` });
  }
  def.hpNow = Math.max(0, def.hpNow - dmg);
  return logs;
}

export function resolveTurn(state: BattleState, rng: Rng = Math.random): BattleState {
  if (state.finished || !bothReady(state)) return state;
  const round = state.round;
  const alive = state.combatants.filter((c) => c.alive);
  const pairs: [Combatant, Combatant][] = [];
  for (const a of alive) {
    const enemy = alive.find((b) => b.team !== a.team && b.alive);
    if (enemy) pairs.push([a, enemy]);
  }
  const logs: CombatLogEntry[] = [{ round, kind: "turn", msg: `— Раунд ${round} —` }];
  for (const [a, d] of pairs) {
    logs.push(...attack(rng, round, a, d));
  }
  for (const c of state.combatants) {
    if (c.hpNow <= 0 && c.alive) {
      c.alive = false;
      logs.push({ round, kind: "dead", defender: c.name, msg: `${c.name} повержен!` });
    }
    c.action = null;
  }
  state.log.push(...logs);
  state.round += 1;

  const teamsAlive = new Set(state.combatants.filter((c) => c.alive).map((c) => c.team));
  if (teamsAlive.size < 2) {
    state.finished = true;
    state.teamWin = teamsAlive.size === 1 ? [...teamsAlive][0] : -1;
    state.log.push({ round, kind: "end", msg: `Бой окончен. Победила команда ${state.teamWin}.` });
  }
  return state;
}

export function isFinished(state: BattleState): boolean {
  return state.finished;
}

export function botAction(state: BattleState, botId: string, rng: Rng = Math.random): TurnAction {
  const self = state.combatants.find((c) => c.id === botId);
  const enemy = state.combatants.find((c) => c.team !== (self?.team ?? 0) && c.alive);
  const zones: HitZone[] = [1, 2, 3, 4];
  const attackZone = zones[Math.floor(rng() * 4)];
  const blockZones = zones.slice().sort(() => rng() - 0.5).slice(0, 2);
  void enemy;
  return { attackZone, blockZones, priems: [] };
}

export function expReward(winnerLevel: number, loserLevel: number): number {
  return Math.max(10, Math.floor(20 * (loserLevel / winnerLevel) + loserLevel * 5));
}
