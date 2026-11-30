import http from "node:http";
import express from "express";
import cors from "cors";
import type { Align, ClassId, InventoryItem } from "@carnage/shared";
import {
  CLASS_BASE, CLASS_LABEL, startingInventory, deriveStats, levelFromExp, expForLevel,
  itemDef, ITEM_DEFS, equipItem, unequipItem, location, canMoveTo, LOCATIONS,
  addItem, CRAFT_RECIPES, canCraft, craft as craftItems, abilitiesForClass,
} from "@carnage/shared";
import { comparePassword, hashPassword, signToken, verifyToken } from "./auth.js";
import * as db from "./db-factory.js";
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

// === SHOP ===
app.get("/api/shop", authMiddleware, (req: AuthedReq, res) => {
  const shopItems = Object.values(ITEM_DEFS).filter((d) => d.price !== undefined).map((d) => ({ defId: d.id, name: d.name, price: d.price, slot: d.slot }));
  res.json({ items: shopItems });
});
app.get("/api/shop/:location", authMiddleware, (req, res) => {
  const shopItems = Object.values(ITEM_DEFS).filter((d) => d.price !== undefined).map((d) => ({ defId: d.id, name: d.name, price: d.price, slot: d.slot }));
  res.json({ location: req.params.location, items: shopItems });
});
app.post("/api/shop/buy", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const defId = req.body.defId as string;
  const def = itemDef(defId);
  if (!def || def.price === undefined) return res.status(400).json({ error: "Нет такого товара." });
  if (c.gold < def.price) return res.status(400).json({ error: "Недостаточно золота." });
  c.gold -= def.price;
  let inv = await db.getInventory(c.id);
  inv = addItem(inv, defId, 1);
  await db.saveInventory(c.id, inv); await db.saveCharacter(c);
  res.json({ inventory: inv, character: c, derived: deriveStats(c.base, c.level, inv) });
});
app.post("/api/shop/sell", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  let inv = await db.getInventory(c.id);
  const item = inv.find((i) => i.uid === req.body.uid);
  if (!item || item.equipped) return res.status(400).json({ error: "Нельзя продать." });
  const def = itemDef(item.defId);
  const price = def?.price ? Math.floor(def.price / 2) : 1;
  c.gold += price * item.qty;
  inv = inv.filter((i) => i.uid !== req.body.uid);
  await db.saveInventory(c.id, inv); await db.saveCharacter(c);
  res.json({ inventory: inv, character: c, derived: deriveStats(c.base, c.level, inv) });
});

// === CRAFT ===
app.get("/api/craft", (_req, res) => {
  res.json({ recipes: CRAFT_RECIPES });
});
app.get("/api/craft/:location", (_req, res) => {
  res.json({ recipes: CRAFT_RECIPES });
});
app.post("/api/craft", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const recipeId = req.body.recipeId as string;
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return res.status(400).json({ error: "Нет такого рецепта." });
  let inv = await db.getInventory(c.id);
  if (!canCraft(inv, recipe)) return res.status(400).json({ error: "Не хватает ресурсов." });
  inv = craftItems(inv, recipe);
  await db.saveInventory(c.id, inv);
  res.json({ inventory: inv, derived: deriveStats(c.base, c.level, inv) });
});

// === BANK OPS ===
app.post("/api/bank/deposit", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const amt = Number(req.body.amount);
  if (amt <= 0 || c.gold < amt) return res.status(400).json({ error: "Недостаточно золота." });
  c.gold -= amt; (c as any).bankGold = ((c as any).bankGold ?? 0) + amt;
  await db.saveCharacter(c);
  res.json({ gold: c.gold, bankGold: (c as any).bankGold });
});
app.post("/api/bank/withdraw", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const amt = Number(req.body.amount);
  const bankGold = (c as any).bankGold ?? 0;
  if (amt <= 0 || bankGold < amt) return res.status(400).json({ error: "Недостаточно золота в банке." });
  (c as any).bankGold = bankGold - amt; c.gold += amt;
  await db.saveCharacter(c);
  res.json({ gold: c.gold, bankGold: (c as any).bankGold });
});

// === SETTINGS SAVE ===
app.post("/api/settings", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  (c as any).settings = { ...((c as any).settings ?? {}), ...req.body };
  await db.saveCharacter(c);
  res.json({ character: c });
});

// === RANKINGS / TOP ===
app.get("/api/top", async (_req, res) => {
  const top = await db.getTopCharacters(50);
  res.json({ players: top.map((c, i) => ({ rank: i + 1, name: c.name, level: c.level, align: c.align, class: c.class, exp: c.exp })) });
});

// === PLAYER PROFILE ===
app.get("/api/player/:name", async (req, res) => {
  const c = await db.getCharacterByName(req.params.name);
  if (!c) return res.status(404).json({ error: "Игрок не найден." });
  const inv = await db.getInventory(c.id);
  res.json({ character: c, derived: deriveStats(c.base, c.level, inv), levelInfo: levelFromExp(c.exp) });
});

// === MAIL ===
app.get("/api/mail", authMiddleware, async (req: AuthedReq, res) => {
  res.json({ messages: await db.getMail(req.charId!) });
});
app.post("/api/mail", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const { to, subject, body } = req.body as { to: string; subject: string; body: string };
  const target = await db.getCharacterByName(to);
  if (!target) return res.status(400).json({ error: "Получатель не найден." });
  const msg = await db.sendMail(c.name, target.id, subject, body);
  res.json({ message: msg });
});
app.post("/api/mail/:id/read", authMiddleware, async (req: AuthedReq, res) => {
  await db.markMailRead(req.charId!, req.params.id);
  res.json({ ok: true });
});

// === EXP TABLE ===
app.get("/api/exp-table", (_req, res) => {
  const table = Array.from({ length: 30 }, (_, i) => ({ level: i + 1, exp: expForLevel(i + 1) }));
  res.json({ table });
});

// === QUESTS ===
app.get("/api/quests", authMiddleware, async (req: AuthedReq, res) => {
  res.json({ quests: await db.getQuests(req.charId!) });
});
app.post("/api/quests/:id/accept", authMiddleware, async (req: AuthedReq, res) => {
  await db.acceptQuest(req.charId!, req.params.id);
  res.json({ ok: true });
});

// === ZAYAVKA (fight applications) ===
const zayavkas = new Map<string, { id: string; createdBy: string; level: number; createdAt: number; participants: string[] }>();
app.post("/api/zayavka", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const id = `zay_${Date.now().toString(36)}`;
  const z = { id, createdBy: c.name, level: c.level, createdAt: Date.now(), participants: [c.name] };
  zayavkas.set(id, z);
  res.json({ zayavka: z });
});
app.post("/api/zayavka/:id/join", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const z = zayavkas.get(req.params.id);
  if (!z) return res.status(404).json({ error: "Заявка не найдена." });
  if (!z.participants.includes(c.name)) z.participants.push(c.name);
  res.json({ zayavka: z });
});

// === NPC DETAIL ===
const NPC_DEFS: Record<string, { name: string; type: string; dialog: string[] }> = {
  wooden_soldier: { name: "Деревянный солдат", type: "training", dialog: ["Готов к тренировке?", "Ударь меня!"] },
  healer_npc: { name: "Целитель", type: "service", dialog: ["Я могу исцелить твои раны.", "Подойди ближе."] },
};
app.get("/api/npc/:id", (req, res) => {
  const npc = NPC_DEFS[req.params.id];
  if (!npc) return res.status(404).json({ error: "NPC не найден." });
  res.json({ npc });
});
app.post("/api/npc/:id/talk", (req, res) => {
  const npc = NPC_DEFS[req.params.id];
  if (!npc) return res.status(404).json({ error: "NPC не найден." });
  res.json({ npc, lines: npc.dialog });
});

// === ABILITIES ===
app.get("/api/abilities", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  res.json({ abilities: abilitiesForClass(c.class, c.level) });
});

// === ENCHANT / REPAIR ===
app.post("/api/item/enchant", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  let inv = await db.getInventory(c.id);
  const item = inv.find((i) => i.uid === req.body.uid);
  if (!item) return res.status(400).json({ error: "Предмет не найден." });
  const cost = 50;
  if (c.gold < cost) return res.status(400).json({ error: "Недостаточно золота." });
  c.gold -= cost;
  (item as any).enchant = ((item as any).enchant ?? 0) + 1;
  await db.saveInventory(c.id, inv); await db.saveCharacter(c);
  res.json({ inventory: inv, character: c, derived: deriveStats(c.base, c.level, inv) });
});
app.post("/api/item/repair", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  let inv = await db.getInventory(c.id);
  const item = inv.find((i) => i.uid === req.body.uid);
  if (!item) return res.status(400).json({ error: "Предмет не найден." });
  const cost = 20;
  if (c.gold < cost) return res.status(400).json({ error: "Недостаточно золота." });
  c.gold -= cost;
  (item as any).durability = 100;
  await db.saveInventory(c.id, inv); await db.saveCharacter(c);
  res.json({ inventory: inv, character: c, derived: deriveStats(c.base, c.level, inv) });
});

// === PETS ===
const pets = new Map<string, { id: string; name: string; type: string; level: number; fed: boolean }[]>();
app.get("/api/pets", authMiddleware, async (req: AuthedReq, res) => {
  const list = pets.get(req.charId!) ?? [{ id: "pet1", name: "Волчонок", type: "wolf", level: 1, fed: true }];
  pets.set(req.charId!, list);
  res.json({ pets: list });
});
app.post("/api/pets/feed", authMiddleware, async (req: AuthedReq, res) => {
  const list = pets.get(req.charId!) ?? [{ id: "pet1", name: "Волчонок", type: "wolf", level: 1, fed: true }];
  const pet = list.find((p) => p.id === req.body.id);
  if (pet) pet.fed = true;
  pets.set(req.charId!, list);
  res.json({ pets: list });
});

// === CLAN ===
const clans = new Map<string, { id: string; name: string; leader: string; members: string[] }>();
app.get("/api/clan", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const clan = [...clans.values()].find((cl) => cl.members.includes(c.name));
  res.json({ clan: clan ?? null });
});
app.post("/api/clan/create", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const name = req.body.name as string;
  const id = `clan_${Date.now().toString(36)}`;
  const clan = { id, name, leader: c.name, members: [c.name] };
  clans.set(id, clan);
  res.json({ clan });
});

// === MARKET ===
const marketListings: { id: string; sellerName: string; defId: string; price: number; at: number }[] = [];
app.get("/api/market", (_req, res) => {
  res.json({ listings: marketListings });
});
app.post("/api/market/sell", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const { uid, price } = req.body as { uid: string; price: number };
  let inv = await db.getInventory(c.id);
  const item = inv.find((i) => i.uid === uid);
  if (!item || item.equipped) return res.status(400).json({ error: "Нельзя продать." });
  const listing = { id: `mkt_${Date.now().toString(36)}`, sellerName: c.name, defId: item.defId, price, at: Date.now() };
  marketListings.push(listing);
  inv = inv.filter((i) => i.uid !== uid);
  await db.saveInventory(c.id, inv);
  res.json({ listings: marketListings, inventory: inv });
});
app.post("/api/market/buy", authMiddleware, async (req: AuthedReq, res) => {
  const c = await db.getCharacter(req.charId!); if (!c) return res.status(404).json({ error: "no char" });
  const listing = marketListings.find((l) => l.id === req.body.id);
  if (!listing) return res.status(400).json({ error: "Лот не найден." });
  if (c.gold < listing.price) return res.status(400).json({ error: "Недостаточно золота." });
  c.gold -= listing.price;
  let inv = await db.getInventory(c.id);
  inv = addItem(inv, listing.defId, 1);
  await db.saveInventory(c.id, inv); await db.saveCharacter(c);
  const idx = marketListings.indexOf(listing); marketListings.splice(idx, 1);
  res.json({ inventory: inv, character: c, listings: marketListings });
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
