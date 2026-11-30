import type { Character, ClassId, Align, InventoryItem } from "@carnage/shared";
import { startingCharacter, startingInventory, uid } from "@carnage/shared";

export interface Account { id: string; email: string; pass_hash: string; }
export interface ChatMsg { author: string; text: string; at: number; }
export interface GatherCd { node: string; until: number; }
export interface BattleLogRow { id: string; combatants: { name: string; team: number }[]; teamWin: number; rounds: number; log: unknown[]; at: number; }

const accounts = new Map<string, Account>();
const accountByEmail = new Map<string, Account>();
const charByAccount = new Map<string, string>();
const characters = new Map<string, Character>();
const inventory = new Map<string, InventoryItem[]>();
const gatherCds = new Map<string, GatherCd[]>();
const chat = new Map<string, ChatMsg[]>();
const battleLogs: BattleLogRow[] = [];

export async function getAccountByEmail(email: string): Promise<Account | null> {
  return accountByEmail.get(email.toLowerCase()) ?? null;
}
export async function createAccount(email: string, passHash: string): Promise<string> {
  const id = uid();
  const acc: Account = { id, email: email.toLowerCase(), pass_hash: passHash };
  accounts.set(id, acc); accountByEmail.set(acc.email, acc);
  return id;
}
export async function createCharacter(accountId: string, name: string, cls: ClassId, align: Align): Promise<Character> {
  const id = uid();
  const c = startingCharacter(id, name, cls, align);
  characters.set(id, c); charByAccount.set(accountId, id);
  inventory.set(id, startingInventory());
  return c;
}
export async function getCharacterByAccount(accountId: string): Promise<Character | null> {
  const cid = charByAccount.get(accountId); return cid ? characters.get(cid) ?? null : null;
}
export async function getCharacter(id: string): Promise<Character | null> { return characters.get(id) ?? null; }
export async function getInventory(charId: string): Promise<InventoryItem[]> { return inventory.get(charId) ?? []; }
export async function saveInventory(charId: string, inv: InventoryItem[]): Promise<void> { inventory.set(charId, inv.map((i) => ({ ...i }))); }
export async function saveCharacter(c: Character): Promise<void> { characters.set(c.id, { ...c }); }
export async function getGatherCooldowns(charId: string): Promise<GatherCd[]> { return gatherCds.get(charId) ?? []; }
export async function setGatherCooldown(charId: string, node: string, now: number): Promise<void> {
  const arr = gatherCds.get(charId) ?? [];
  const next = arr.filter((c) => c.node !== node); next.push({ node, until: now });
  gatherCds.set(charId, next);
}
export async function addChat(room: string, author: string, text: string): Promise<void> {
  const arr = chat.get(room) ?? []; arr.push({ author, text, at: Date.now() }); chat.set(room, arr.slice(-200));
}
export async function getChat(room: string): Promise<ChatMsg[]> { return chat.get(room) ?? []; }
export async function saveBattleLog(combatants: { name: string; team: number }[], teamWin: number, rounds: number, log: unknown[]): Promise<void> {
  battleLogs.push({ id: uid(), combatants, teamWin, rounds, log, at: Date.now() });
}
export async function getBattleLogs(): Promise<BattleLogRow[]> { return battleLogs.slice(-50); }

export interface MailMsg { id: string; from: string; to: string; subject: string; body: string; read: boolean; at: number; }
const mail = new Map<string, MailMsg[]>();
export async function getMail(charId: string): Promise<MailMsg[]> { return mail.get(charId) ?? []; }
export async function sendMail(from: string, to: string, subject: string, body: string): Promise<MailMsg> {
  const msg: MailMsg = { id: uid(), from, to, subject, body, read: false, at: Date.now() };
  const arr = mail.get(to) ?? []; arr.push(msg); mail.set(to, arr); return msg;
}
export async function markMailRead(charId: string, msgId: string): Promise<void> {
  const arr = mail.get(charId) ?? []; const m = arr.find((x) => x.id === msgId); if (m) m.read = true;
}

export async function getTopCharacters(limit = 20): Promise<Character[]> {
  return [...characters.values()].sort((a, b) => b.exp - a.exp).slice(0, limit);
}

export async function getCharacterByName(name: string): Promise<Character | null> {
  const lower = name.toLowerCase();
  for (const c of characters.values()) if (c.name.toLowerCase() === lower) return c;
  return null;
}

export interface QuestState { questId: string; status: "available" | "active" | "done"; }
const quests = new Map<string, QuestState[]>();
export async function getQuests(charId: string): Promise<QuestState[]> { return quests.get(charId) ?? []; }
export async function acceptQuest(charId: string, questId: string): Promise<void> {
  const arr = quests.get(charId) ?? []; if (!arr.some((q) => q.questId === questId)) arr.push({ questId, status: "active" });
  quests.set(charId, arr);
}
export async function completeQuest(charId: string, questId: string): Promise<void> {
  const arr = quests.get(charId) ?? [];
  const q = arr.find((x) => x.questId === questId);
  if (q) q.status = "done";
  else arr.push({ questId, status: "done" });
  quests.set(charId, arr);
}

