import { Pool } from "pg";
import type { Character, ClassId, Align, InventoryItem, BaseStats } from "@carnage/shared";
import { startingCharacter, startingInventory, uid } from "@carnage/shared";

export interface Account { id: string; email: string; pass_hash: string; }
export interface ChatMsg { author: string; text: string; at: number; }
export interface GatherCd { node: string; until: number; }
export interface BattleLogRow { id: string; combatants: { name: string; team: number }[]; teamWin: number; rounds: number; log: unknown[]; at: number; }
export interface MailMsg { id: string; from: string; to: string; subject: string; body: string; read: boolean; at: number; }
export interface QuestState { questId: string; status: "available" | "active" | "done"; }

let pool: Pool | null = null;
function getPool(): Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  pool = new Pool({ connectionString });
  pool.on("error", (err) => console.error("[db-postgres] idle pool error:", err.message));
  return pool;
}

interface CharRow {
  id: string; account_id: string; name: string; class: string; align: string;
  level: number; exp: string; base: BaseStats; hp_now: number; mp_now: number;
  gold: number; location_id: string;
}
function rowToCharacter(r: CharRow): Character {
  return {
    id: r.id,
    name: r.name,
    class: r.class as ClassId,
    align: r.align as Align,
    level: r.level,
    exp: Number(r.exp),
    base: r.base,
    hpNow: r.hp_now,
    mpNow: r.mp_now,
    gold: r.gold,
    locationId: r.location_id,
  };
}

export async function getAccountByEmail(email: string): Promise<Account | null> {
  const { rows } = await getPool().query("SELECT id, email, pass_hash FROM accounts WHERE email = $1", [email.toLowerCase()]);
  return rows[0] ? (rows[0] as Account) : null;
}

export async function createAccount(email: string, passHash: string): Promise<string> {
  const id = uid();
  await getPool().query("INSERT INTO accounts (id, email, pass_hash) VALUES ($1, $2, $3)", [id, email.toLowerCase(), passHash]);
  return id;
}

export async function createCharacter(accountId: string, name: string, cls: ClassId, align: Align): Promise<Character> {
  const id = uid();
  const c = startingCharacter(id, name, cls, align);
  const p = getPool();
  await p.query(
    `INSERT INTO characters (id, account_id, name, class, align, level, exp, base, hp_now, mp_now, gold, location_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [c.id, accountId, c.name, c.class, c.align, c.level, c.exp, JSON.stringify(c.base), c.hpNow, c.mpNow, c.gold, c.locationId],
  );
  await p.query("INSERT INTO inventory (char_id, items) VALUES ($1, $2)", [id, JSON.stringify(startingInventory())]);
  return c;
}

export async function getCharacterByAccount(accountId: string): Promise<Character | null> {
  const { rows } = await getPool().query("SELECT * FROM characters WHERE account_id = $1", [accountId]);
  return rows[0] ? rowToCharacter(rows[0] as CharRow) : null;
}

export async function getCharacter(id: string): Promise<Character | null> {
  const { rows } = await getPool().query("SELECT * FROM characters WHERE id = $1", [id]);
  return rows[0] ? rowToCharacter(rows[0] as CharRow) : null;
}

export async function getInventory(charId: string): Promise<InventoryItem[]> {
  const { rows } = await getPool().query("SELECT items FROM inventory WHERE char_id = $1", [charId]);
  return rows[0] ? (rows[0].items as InventoryItem[]) : [];
}

export async function saveInventory(charId: string, inv: InventoryItem[]): Promise<void> {
  await getPool().query(
    `INSERT INTO inventory (char_id, items) VALUES ($1, $2)
     ON CONFLICT (char_id) DO UPDATE SET items = EXCLUDED.items`,
    [charId, JSON.stringify(inv)],
  );
}

export async function saveCharacter(c: Character): Promise<void> {
  await getPool().query(
    `UPDATE characters SET name = $1, class = $2, align = $3, level = $4, exp = $5,
     base = $6, hp_now = $7, mp_now = $8, gold = $9, location_id = $10 WHERE id = $11`,
    [c.name, c.class, c.align, c.level, c.exp, JSON.stringify(c.base), c.hpNow, c.mpNow, c.gold, c.locationId, c.id],
  );
}

export async function getGatherCooldowns(charId: string): Promise<GatherCd[]> {
  const { rows } = await getPool().query("SELECT node, until FROM gather_cooldowns WHERE char_id = $1", [charId]);
  return rows.map((r) => ({ node: r.node, until: Number(r.until) }));
}

export async function setGatherCooldown(charId: string, node: string, now: number): Promise<void> {
  await getPool().query(
    `INSERT INTO gather_cooldowns (char_id, node, until) VALUES ($1, $2, $3)
     ON CONFLICT (char_id, node) DO UPDATE SET until = EXCLUDED.until`,
    [charId, node, now],
  );
}

export async function addChat(room: string, author: string, text: string): Promise<void> {
  await getPool().query("INSERT INTO chat (room, author, text, at) VALUES ($1, $2, $3, $4)", [room, author, text, Date.now()]);
}

export async function getChat(room: string): Promise<ChatMsg[]> {
  const { rows } = await getPool().query(
    "SELECT author, text, at FROM (SELECT * FROM chat WHERE room = $1 ORDER BY at DESC LIMIT 200) sub ORDER BY at ASC",
    [room],
  );
  return rows.map((r) => ({ author: r.author, text: r.text, at: Number(r.at) }));
}

export async function saveBattleLog(combatants: { name: string; team: number }[], teamWin: number, rounds: number, log: unknown[]): Promise<void> {
  await getPool().query(
    "INSERT INTO battle_logs (id, combatants, team_win, rounds, log, at) VALUES ($1, $2, $3, $4, $5, $6)",
    [uid(), JSON.stringify(combatants), teamWin, rounds, JSON.stringify(log), Date.now()],
  );
}

export async function getBattleLogs(): Promise<BattleLogRow[]> {
  const { rows } = await getPool().query(
    "SELECT id, combatants, team_win, rounds, log, at FROM (SELECT * FROM battle_logs ORDER BY at DESC LIMIT 50) sub ORDER BY at ASC",
  );
  return rows.map((r) => ({
    id: r.id,
    combatants: r.combatants as { name: string; team: number }[],
    teamWin: r.team_win,
    rounds: r.rounds,
    log: r.log as unknown[],
    at: Number(r.at),
  }));
}

export async function getMail(charId: string): Promise<MailMsg[]> {
  const { rows } = await getPool().query("SELECT id, from_char, to_char, subject, body, read, at FROM mail WHERE to_char = $1 ORDER BY at ASC", [charId]);
  return rows.map((r) => ({ id: r.id, from: r.from_char, to: r.to_char, subject: r.subject, body: r.body, read: r.read, at: Number(r.at) }));
}

export async function sendMail(from: string, to: string, subject: string, body: string): Promise<MailMsg> {
  const msg: MailMsg = { id: uid(), from, to, subject, body, read: false, at: Date.now() };
  await getPool().query(
    "INSERT INTO mail (id, from_char, to_char, subject, body, read, at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [msg.id, msg.from, msg.to, msg.subject, msg.body, msg.read, msg.at],
  );
  return msg;
}

export async function markMailRead(charId: string, msgId: string): Promise<void> {
  await getPool().query("UPDATE mail SET read = TRUE WHERE id = $1 AND to_char = $2", [msgId, charId]);
}

export async function getTopCharacters(limit = 20): Promise<Character[]> {
  const { rows } = await getPool().query("SELECT * FROM characters ORDER BY exp DESC LIMIT $1", [limit]);
  return rows.map((r) => rowToCharacter(r as CharRow));
}

export async function getCharacterByName(name: string): Promise<Character | null> {
  const { rows } = await getPool().query("SELECT * FROM characters WHERE LOWER(name) = LOWER($1) LIMIT 1", [name]);
  return rows[0] ? rowToCharacter(rows[0] as CharRow) : null;
}

export async function getQuests(charId: string): Promise<QuestState[]> {
  const { rows } = await getPool().query("SELECT quest_id, status FROM quests WHERE char_id = $1", [charId]);
  return rows.map((r) => ({ questId: r.quest_id, status: r.status as QuestState["status"] }));
}

export async function acceptQuest(charId: string, questId: string): Promise<void> {
  await getPool().query(
    "INSERT INTO quests (char_id, quest_id, status) VALUES ($1, $2, 'active') ON CONFLICT (char_id, quest_id) DO NOTHING",
    [charId, questId],
  );
}

export async function completeQuest(charId: string, questId: string): Promise<void> {
  await getPool().query(
    `INSERT INTO quests (char_id, quest_id, status) VALUES ($1, $2, 'done')
     ON CONFLICT (char_id, quest_id) DO UPDATE SET status = 'done'`,
    [charId, questId],
  );
}
