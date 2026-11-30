import type { WebSocket } from "ws";
import type {
  BattleState,
  BattleView,
  Character,
  ClientMessage,
  CombatLogEntry,
  InventoryItem,
  PlayerView,
  ServerMessage,
  TurnAction,
} from "@carnage/shared";
import type { CombatantSpec } from "@carnage/shared";
import {
  CRAFT_RECIPES,
  addItem,
  botAction,
  bothReady,
  canCraft,
  canMoveTo,
  cooldownRemaining,
  craft as craftItems,
  createBattle,
  deriveStats,
  equipItem,
  expReward,
  gatherResult,
  isFinished,
  itemDef,
  levelFromExp,
  location,
  resolveTurn,
  startingInventory,
  submitAction,
  unequipItem,
} from "@carnage/shared";
import * as db from "./db-factory.js";

export interface Session {
  ws: WebSocket;
  character: Character;
  inventory: InventoryItem[];
  battleId: string | null;
  send: (m: ServerMessage) => void;
}

interface BattleInstance {
  state: BattleState;
  charToCombatant: Map<string, string>;
  combatantToChar: Map<string, string | null>;
}

interface Challenge {
  id: string;
  fromId: string;
  toId: string;
  at: number;
}

function uid(): string {
  return (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID?.() ??
    Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function hpAll(c: Character, inv: InventoryItem[]): number {
  return deriveStats(c.base, c.level, inv).hpAll;
}

function playerView(s: Session): PlayerView {
  return {
    id: s.character.id,
    name: s.character.name,
    level: s.character.level,
    class: s.character.class,
    align: s.character.align,
    hpNow: s.character.hpNow,
    hpAll: hpAll(s.character, s.inventory),
    locationId: s.character.locationId,
  };
}

function toView(state: BattleState, youId: string): BattleView {
  return {
    id: state.id,
    round: state.round,
    teamWin: state.teamWin,
    finished: state.finished,
    youId,
    combatants: state.combatants.map((c) => ({
      id: c.id,
      name: c.name,
      team: c.team,
      isBot: c.isBot,
      hpNow: c.hpNow,
      hpAll: c.hpAll,
      alive: c.alive,
      action: c.action ? { attackZone: c.action.attackZone, blockZones: c.action.blockZones } : null,
    })),
  };
}

export class GameWorld {
  sessions = new Map<string, Session>();
  battles = new Map<string, BattleInstance>();
  challenges = new Map<string, Challenge>();

  onlineAt(locationId: string): PlayerView[] {
    return [...this.sessions.values()].filter((s) => s.character.locationId === locationId).map(playerView);
  }

  broadcastLocation(locationId: string, msg: ServerMessage, except?: string) {
    for (const s of this.sessions.values()) {
      if (s.character.locationId === locationId && s.character.id !== except) s.send(msg);
    }
  }

  regen(s: Session) {
    const all = hpAll(s.character, s.inventory);
    s.character.hpNow = Math.min(all, s.character.hpNow + Math.ceil(all * 0.05));
    s.character.mpNow = Math.min(deriveStats(s.character.base, s.character.level, s.inventory).mpAll, s.character.mpNow + 5);
  }

  async join(s: Session) {
    this.sessions.set(s.character.id, s);
    const online = this.onlineAt(s.character.locationId);
    s.send({
      t: "hello",
      character: s.character,
      inventory: s.inventory,
      location: s.character.locationId,
      online,
      gatherCooldowns: await db.getGatherCooldowns(s.character.id),
    });
    this.broadcastLocation(s.character.locationId, { t: "online", players: online }, s.character.id);
  }

  leave(charId: string) {
    const s = this.sessions.get(charId);
    if (!s) return;
    if (s.battleId) this.forfeit(charId);
    this.sessions.delete(charId);
    this.broadcastLocation(s.character.locationId, { t: "online", players: this.onlineAt(s.character.locationId) });
  }

  forfeit(charId: string) {
    const s = this.sessions.get(charId);
    if (!s || !s.battleId) return;
    const bi = this.battles.get(s.battleId);
    if (bi) {
      const cid = bi.charToCombatant.get(charId);
      if (cid) {
        const c = bi.state.combatants.find((x) => x.id === cid);
        if (c) { c.alive = false; c.hpNow = 0; }
      }
      this.finishBattle(bi);
    }
    s.battleId = null;
  }

  async handle(s: Session, msg: ClientMessage) {
    switch (msg.t) {
      case "move": return this.move(s, msg.to);
      case "gather": return this.gather(s);
      case "equip": return this.equip(s, msg.uid);
      case "unequip": return this.unequip(s, msg.uid);
      case "buy": return this.buy(s, msg.defId);
      case "sell": return this.sell(s, msg.uid);
      case "craft": return this.craft(s, msg.recipeId);
      case "chat": return this.chat(s, msg.text);
      case "who": return s.send({ t: "online", players: this.onlineAt(s.character.locationId) });
      case "challenge": return this.challenge(s, msg.targetId);
      case "accept": return this.accept(s, msg.challengeId);
      case "decline": return this.decline(s, msg.challengeId);
      case "botFight": return this.botFight(s);
      case "battleAction": return this.battleAction(s, msg);
      case "battleLeave": return this.forfeit(s.character.id);
    }
  }

  async move(s: Session, to: string) {
    if (!canMoveTo(s.character.locationId, to)) return s.send({ t: "error", msg: "Туда нельзя пройти." });
    const old = s.character.locationId;
    this.regen(s);
    s.character.locationId = to;
    await db.saveCharacter(s.character);
    const online = this.onlineAt(to);
    s.send({ t: "location", location: to, online });
    s.send({ t: "character", character: s.character });
    this.broadcastLocation(old, { t: "online", players: this.onlineAt(old) });
    this.broadcastLocation(to, { t: "online", players: online }, s.character.id);
  }

  async gather(s: Session) {
    const loc = location(s.character.locationId);
    if (!loc || !loc.gather) return s.send({ t: "error", msg: "Здесь нечего добывать." });
    const cds = await db.getGatherCooldowns(s.character.id);
    const cd = cds.find((c) => c.node === loc.gather!.node);
    const now = Date.now();
    const remain = cd ? cooldownRemaining(cd.until, loc.gather.cooldownSec, now) : 0;
    if (remain > 0) return s.send({ t: "error", msg: `Отдыхайте ещё ${Math.ceil(remain / 1000)}с.` });
    s.inventory = gatherResult(s.inventory, loc.gather.yields, loc.gather.amount);
    await db.saveInventory(s.character.id, s.inventory);
    await db.setGatherCooldown(s.character.id, loc.gather.node, now);
    const until = now + loc.gather.cooldownSec * 1000;
    s.send({ t: "gatherResult", yields: loc.gather.yields, amount: loc.gather.amount, until });
    s.send({ t: "inventory", inventory: s.inventory });
    s.send({ t: "cooldowns", cooldowns: [...cds.filter((c) => c.node !== loc.gather!.node), { node: loc.gather.node, until }] });
  }

  async equip(s: Session, uid: string) {
    s.inventory = equipItem(s.inventory, uid, s.character.level);
    await db.saveInventory(s.character.id, s.inventory);
    s.send({ t: "inventory", inventory: s.inventory });
    s.send({ t: "character", character: s.character });
  }

  async unequip(s: Session, uid: string) {
    s.inventory = unequipItem(s.inventory, uid);
    await db.saveInventory(s.character.id, s.inventory);
    s.send({ t: "inventory", inventory: s.inventory });
    s.send({ t: "character", character: s.character });
  }

  async buy(s: Session, defId: string) {
    if (s.character.locationId !== "shop") return s.send({ t: "error", msg: "Магазин только в гос. магазине." });
    const def = itemDef(defId);
    if (!def || def.price === undefined) return s.send({ t: "error", msg: "Нет такого товара." });
    if (s.character.gold < def.price) return s.send({ t: "error", msg: "Недостаточно золота." });
    s.character.gold -= def.price;
    s.inventory = addItem(s.inventory, defId, 1);
    await db.saveInventory(s.character.id, s.inventory);
    await db.saveCharacter(s.character);
    s.send({ t: "inventory", inventory: s.inventory });
    s.send({ t: "character", character: s.character });
  }

  async sell(s: Session, uid: string) {
    const inv = s.inventory.find((i) => i.uid === uid);
    if (!inv || inv.equipped) return s.send({ t: "error", msg: "Нельзя продать." });
    const def = itemDef(inv.defId);
    const price = def?.price ? Math.floor(def.price / 2) : 1;
    s.character.gold += price * inv.qty;
    s.inventory = s.inventory.filter((i) => i.uid !== uid);
    await db.saveInventory(s.character.id, s.inventory);
    await db.saveCharacter(s.character);
    s.send({ t: "inventory", inventory: s.inventory });
    s.send({ t: "character", character: s.character });
  }

  async craft(s: Session, recipeId: string) {
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return s.send({ t: "error", msg: "Нет такого рецепта." });
    if (!canCraft(s.inventory, recipe)) return s.send({ t: "error", msg: "Не хватает ресурсов." });
    s.inventory = craftItems(s.inventory, recipe);
    await db.saveInventory(s.character.id, s.inventory);
    s.send({ t: "inventory", inventory: s.inventory });
  }

  async chat(s: Session, text: string) {
    const t = text.slice(0, 300).trim();
    if (!t) return;
    const room = s.character.locationId;
    await db.addChat(room, s.character.name, t);
    const msg: ServerMessage = { t: "chat", author: s.character.name, text: t, at: Date.now() };
    this.broadcastLocation(room, msg);
  }

  challenge(s: Session, targetId: string) {
    const target = this.sessions.get(targetId);
    if (!target || target.character.locationId !== s.character.locationId) return s.send({ t: "error", msg: "Игрок не здесь." });
    if (s.battleId || target.battleId) return s.send({ t: "error", msg: "Игрок уже в бою." });
    const id = uid();
    this.challenges.set(id, { id, fromId: s.character.id, toId: targetId, at: Date.now() });
    target.send({ t: "challenged", challengeId: id, by: playerView(s) });
    setTimeout(() => {
      const ch = this.challenges.get(id);
      if (ch && !this.battles.has(id)) {
        this.challenges.delete(id);
        this.sessions.get(ch.fromId)?.send({ t: "challengeResolved", accepted: false });
      }
    }, 20000);
  }

  decline(s: Session, challengeId: string) {
    const ch = this.challenges.get(challengeId);
    if (!ch || ch.toId !== s.character.id) return;
    this.challenges.delete(challengeId);
    this.sessions.get(ch.fromId)?.send({ t: "challengeResolved", accepted: false });
  }

  accept(s: Session, challengeId: string) {
    const ch = this.challenges.get(challengeId);
    if (!ch || ch.toId !== s.character.id) return;
    this.challenges.delete(challengeId);
    const a = this.sessions.get(ch.fromId);
    const b = this.sessions.get(ch.toId);
    if (!a || !b) return;
    this.startBattle([a, b], false);
    a.send({ t: "challengeResolved", accepted: true });
    b.send({ t: "challengeResolved", accepted: true });
  }

  botFight(s: Session) {
    if (s.battleId) return;
    this.startBattle([s], true);
  }

  startBattle(participants: Session[], vsBot: boolean) {
    const specs: CombatantSpec[] = participants.map((p) => ({
      id: p.character.id,
      name: p.character.name,
      team: 1,
      isBot: false,
      base: p.character.base,
      level: p.character.level,
      items: p.inventory,
      hpNow: p.character.hpNow,
      mpNow: p.character.mpNow,
    }));
    if (vsBot) {
      specs.push({
        id: uid(),
        name: "Тренировочный бот",
        team: 2,
        isBot: true,
        base: { sila: 7, lovkost: 5, intua: 3, vinosl: 7 },
        level: participants[0].character.level,
        items: startingInventory(),
      });
    } else {
      specs[1].team = 2;
    }
    const state = createBattle(specs);
    const bi: BattleInstance = {
      state,
      charToCombatant: new Map(),
      combatantToChar: new Map(),
    };
    for (const p of participants) {
      bi.charToCombatant.set(p.character.id, p.character.id);
      bi.combatantToChar.set(p.character.id, p.character.id);
      p.battleId = state.id;
    }
    if (vsBot) bi.combatantToChar.set(specs[1].id, null);
    this.battles.set(state.id, bi);
    for (const p of participants) p.send({ t: "battleStart", battle: toView(state, p.character.id) });
  }

  battleAction(s: Session, action: TurnAction) {
    if (!s.battleId) return;
    const bi = this.battles.get(s.battleId);
    if (!bi) return;
    const cid = bi.charToCombatant.get(s.character.id);
    if (!cid) return;
    submitAction(bi.state, cid, action);
    const botCid = [...bi.combatantToChar.entries()].find(([, ch]) => ch === null)?.[0];
    if (botCid) submitAction(bi.state, botCid, botAction(bi.state, botCid));
    if (bothReady(bi.state)) {
      const before = bi.state.log.length;
      resolveTurn(bi.state);
      const newLog = bi.state.log.slice(before);
      this.broadcastBattle(bi, newLog);
      if (isFinished(bi.state)) this.finishBattle(bi);
    } else {
      this.broadcastBattle(bi, []);
    }
  }

  broadcastBattle(bi: BattleInstance, log: CombatLogEntry[]) {
    for (const [charId, cid] of bi.charToCombatant) {
      const s = this.sessions.get(charId);
      s?.send({ t: "battleUpdate", battle: toView(bi.state, cid), log });
    }
  }

  finishBattle(bi: BattleInstance) {
    if (!bi.state.finished) {
      const teamsAlive = new Set(bi.state.combatants.filter((c) => c.alive).map((c) => c.team));
      bi.state.finished = true;
      bi.state.teamWin = teamsAlive.size === 1 ? [...teamsAlive][0] : -1;
    }
    const winner = bi.state.teamWin;
    for (const [charId, cid] of bi.charToCombatant) {
      const s = this.sessions.get(charId);
      if (!s) continue;
      const combatant = bi.state.combatants.find((c) => c.id === cid)!;
      s.character.hpNow = Math.max(1, combatant.hpNow);
      let expGain = 0;
      if (combatant.team === winner) {
        expGain = expReward(s.character.level, s.character.level);
        s.character.exp += expGain;
        const lv = levelFromExp(s.character.exp);
        if (lv.level > s.character.level) {
          s.character.level = lv.level;
          s.character.base.sila += 1;
          s.character.base.vinosl += 1;
        }
        s.character.gold += 10;
      }
      s.battleId = null;
      db.saveCharacter(s.character);
      s.send({ t: "battleEnd", teamWin: winner, expGain, character: s.character });
    }
    db.saveBattleLog(
      bi.state.combatants.map((c) => ({ name: c.name, team: c.team })),
      bi.state.teamWin,
      bi.state.round,
      bi.state.log.slice(-20),
    );
    this.battles.delete(bi.state.id);
  }
}
