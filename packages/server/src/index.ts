import http from "node:http";
import express from "express";
import cors from "cors";
import type { Align, ClassId, InventoryItem } from "@carnage/shared";
import {
  CLASS_BASE, CLASS_LABEL, startingInventory, deriveStats, levelFromExp,
  itemDef, ITEM_DEFS, equipItem, unequipItem, location, canMoveTo, LOCATIONS,
} from "@carnage/shared";
import { comparePassword, hashPassword, signToken, verifyToken } from "./auth.js";
import * as db from "./db.js";
import { GameWorld } from "./world.js";
import { attachWs } from "./ws.js";

const PORT = Number(process.env.PORT ?? 4000);
const WEB_ORIGIN = process.env.WEB_ORIGIN ?? "http://localhost:3000";

const app = express();
app.use(express.json());
app.use(cors({ origin: [WEB_ORIGIN, "http://localhost:3000"], "credentials": true }));

const server = http.createServer(app);
const world = new GameWorld();
attachWs(server, world);

const CLASSES: ClassId[] = ["warrior", "rogue", "mage", "healer"];
const ALIGNS: Align[] = ["light", "dark", "neutral"];

interface AuthedReq extends express.Request { charId?: string; accountId?: string; }
function authMiddleware(req: AuthedReq, res: express.Response, next: express.NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return res.status(401).json({ error: "no token" });
  const p = verifyToken(h.slice(7));
  if (!p) return res.status(401).json({ error: "bad token" });
  req.accountId = p.accountId; req.charId = p.characterId; next();
}

// === AUTH ===
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, name, class: cls, align } = req.body as Record<string, string>;
    if (!email || !password || !name) return res.status(400).json({ error: "Заполните все поля." });
    if (!CLASSES.includes(cls as ClassId)) return res.status(400).json({ error: "Неверный класс." });
    if (!ALIGNS.includes(align as Align)) return res.status(400).json({ error: "Неверная склонность." });
    if (password.length < 4) return res.status(400).json({ error: "Пароль слишком короткий." });
    if (await db.getAccountByEmail(email)) return res.status(409).json({ error: "Email уже занят." });
    const accountId = await db.createAccount(email, await hashPassword(password));
    const character = await db.createCharacter(accountId, name.slice(0, 20), cls as ClassId, align as Align);
    const inventory = startingInventory();
    await db.saveInventory(character.id, inventory);
    res.json({ token: signToken({ accountId, characterId: character.id }), character, inventory });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body as Record<string, string>;
    if (!email || !password) return res.status(400).json({ error: "Введите email и пароль." });
    const acc = await db.getAccountByEmail(email);
    if (!acc || !(await comparePassword(password, acc.pass_hash))) return res.status(401).json({ error: "Неверный email или пароль." });
    const character = await db.getCharacterByAccount(acc.id);
    if (!character) return res.status(404).json({ error: "Персонаж не найден." });
    res.json({ token: signToken({ accountId: acc.id, characterId: character.id }), character, inventory: await db.getInventory(character.id) });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

app.get("/api/auth/me", authMiddleware, async (req: AuthedReq, res) => {
  const character = await db.getCharacter(req.charId!);
  if (!character) return res.status(404).json({ error: "no character" });
  res.json({ character, inventory: await db.getInventory(character.id) });
});

// === GAME REST (Carnage .pl-style) ===
app.get("/api/main", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const inv = await db.getInventory(c.id);
  res.json({ character: c, inventory: inv, location: location(c.locationId), online: world.onlineAt(c.locationId) });
});

app.get("/api/char", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const inv = await db.getInventory(c.id);
  const d = deriveStats(c.base, c.level, inv);
  const lv = levelFromExp(c.exp);
  res.json({ character: c, inventory: inv, derived: d, levelInfo: lv });
});

app.post("/api/char/equip", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  let inv = await db.getInventory(c.id);
  inv = equipItem(inv, req.body.uid, c.level);
  await db.saveInventory(c.id, inv);
  res.json({ inventory: inv, character: c, derived: deriveStats(c.base, c.level, inv) });
});

app.post("/api/char/unequip", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  let inv = await db.getInventory(c.id);
  inv = unequipItem(inv, req.body.uid);
  await db.saveInventory(c.id, inv);
  res.json({ inventory: inv, character: c, derived: deriveStats(c.base, c.level, inv) });
});

app.get("/api/map", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const loc = location(c.locationId);
  res.json({ current: c.locationId, location: loc, exits: loc?.exits ?? [], locations: LOCATIONS });
});

app.post("/api/map/move", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const to = req.body.to as string;
  if (!canMoveTo(c.locationId, to)) return res.status(400).json({ error: "Туда нельзя пройти." });
  c.locationId = to; await db.saveCharacter(c);
  res.json({ character: c, location: location(to) });
});

app.get("/api/bank", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  res.json({ gold: c.gold, location: c.locationId });
});

app.get("/api/stats", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const inv = await db.getInventory(c.id);
  res.json({ character: c, derived: deriveStats(c.base, c.level, inv), levelInfo: levelFromExp(c.exp) });
});

app.get("/api/settings", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  res.json({ character: c });
});

app.get("/api/npc", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  res.json({ location: c.locationId, npcs: [{ id: "wooden_soldier", name: "Деревянный солдат", type: "training" }] });
});

app.get("/api/questbook", authMiddleware, async (_req, res) => {
  res.json({ quests: [] });
});

app.get("/api/zayavka", authMiddleware, async (_req, res) => {
  res.json({ applications: [] });
});

app.get("/api/locations", (_req, res) => res.json({ locations: LOCATIONS }));

app.get("/api/chat/:room", async (req, res) => {
  res.json({ messages: await db.getChat(req.params.room) });
});

app.get("/api/online/:location", (req, res) => {
  res.json({ players: world.onlineAt(req.params.location) });
});

app.get("/api/items", (_req, res) => {
  res.json({ items: Object.values(ITEM_DEFS) });
});

app.get("/health", (_req, res) => res.json({ ok: true, classes: CLASSES.map((c) => ({ id: c, label: CLASS_LABEL[c], base: CLASS_BASE[c] })) }));

// Seed test account.
async function seed() {
  const email = "test@test.test";
  if (await db.getAccountByEmail(email)) return;
  const accId = await db.createAccount(email, await hashPassword("test"));
  const c = await db.createCharacter(accId, "Test001", "warrior", "neutral");
  console.log(`[seed] test account: ${email} / test — character ${c.name} (${c.id})`);
}

await seed();
server.listen(PORT, () => console.log(`[server] http+ws on :${PORT}`));
