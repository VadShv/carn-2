export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const API_BASE = `${API_URL}/api`;
export const WS_URL = API_URL.replace(/^http/, "ws");

const TOKEN_KEY = "carnage_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, t);
}
export function clearToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const r = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error ?? `HTTP ${r.status}`);
  return j as T;
}

function post<T>(path: string, body: unknown): Promise<T> {
  return req<T>(path, { method: "POST", body: JSON.stringify(body) });
}
function get<T>(path: string): Promise<T> {
  return req<T>(path);
}

export interface AuthResponse {
  token: string;
  characterId?: string;
}

export async function register(body: {
  email: string;
  password: string;
  name: string;
  sex: "M" | "F";
  class: string;
  align: string;
}): Promise<AuthResponse> {
  return post<AuthResponse>("/auth/register", body);
}

export async function login(body: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return post<AuthResponse>("/auth/login", body);
}

export async function getMain(): Promise<unknown> {
  return get("/main");
}
export async function getChar(): Promise<unknown> {
  return get("/char");
}
export async function equip(uid: string): Promise<unknown> {
  return post("/char/equip", { uid });
}
export async function unequip(uid: string): Promise<unknown> {
  return post("/char/unequip", { uid });
}
export async function getMap(): Promise<unknown> {
  return get("/map");
}
export async function move(to: string): Promise<unknown> {
  return post("/map/move", { to });
}
// === Shop ===
export interface ShopItem {
  defId: string;
  name: string;
  price: number;
  lvl?: number;
  slot?: string;
  stats?: string;
}
export interface ShopResponse { items: ShopItem[]; }
export async function getShop(): Promise<ShopResponse> {
  return get("/shop");
}

// === Rankings ===
export interface TopPlayer {
  id: string;
  name: string;
  level: number;
  class: string;
  align?: string;
  exp?: number;
}
export interface TopResponse { players: TopPlayer[]; }
export async function getTop(): Promise<TopResponse> {
  return get("/top");
}

// === Bank ===
export interface BankResponse { gold: number; bank: number; location?: string; }
export interface BankOpResponse { gold: number; bank: number; }
export async function getBank(): Promise<BankResponse> {
  return get("/bank");
}
export async function bankDeposit(amount: number): Promise<BankOpResponse> {
  return post("/bank/deposit", { amount });
}
export async function bankWithdraw(amount: number): Promise<BankOpResponse> {
  return post("/bank/withdraw", { amount });
}
export async function bankTransfer(to: string, amount: number): Promise<BankOpResponse> {
  return post("/bank/transfer", { to, amount });
}

// === Settings ===
export interface Anketa {
  name: string;
  birthday: string;
  city: string;
  deviz: string;
  homepage: string;
  comment: string;
}
export interface SettingsResponse {
  character?: { name: string; deviz?: string; birthday?: string };
  anketa?: Partial<Anketa>;
  security?: { email?: string };
  options?: { translit?: number; sound?: number; nochat?: number };
}
export interface SaveSettingsResponse { ok: boolean; }
export async function getSettings(): Promise<SettingsResponse> {
  return get("/settings");
}
export async function saveSettings(body: Record<string, unknown>): Promise<SaveSettingsResponse> {
  return post("/settings", body);
}

// === Quests ===
export type QuestCategory = "current" | "repeatable" | "archive";
export interface Quest {
  id: string;
  title: string;
  npcName: string;
  npcLevel: number;
  city: string;
  timeLimit: string;
  category: QuestCategory;
  status: "available" | "active" | "done";
  desc?: string;
  reward?: string;
  progress?: string;
}
export interface QuestCategoryInfo { id: QuestCategory; label: string; }
export interface QuestResponse {
  quests: Quest[];
  categories: QuestCategoryInfo[];
  dailyQuestCount: { done: number; total: number };
}
export async function getQuests(): Promise<QuestResponse> {
  return get("/quests");
}
export async function acceptQuest(id: string): Promise<QuestResponse> {
  return post("/quests/accept", { id });
}
export async function completeQuest(id: string): Promise<QuestResponse> {
  return post("/quests/complete", { id });
}

// === Player profile ===
export interface PlayerProfile {
  id: string;
  name: string;
  level: number;
  class: string;
  align: string;
  exp: number;
  hpNow: number;
  hpAll: number;
  gold: number;
  base?: { sila: number; lovkost: number; intua: number; vinosl: number };
  equipment?: { slot: string; name: string }[];
  locationId?: string;
  deviz?: string;
}
export async function getPlayer(id: string): Promise<PlayerProfile> {
  return get(`/player/${encodeURIComponent(id)}`);
}

// === Mail ===
export interface MailMsg {
  id: string;
  from: string;
  to?: string;
  subject?: string;
  text: string;
  at: number;
  read: boolean;
}
export interface MailResponse { messages: MailMsg[]; }
export async function getMail(): Promise<MailResponse> {
  return get("/mail");
}
export async function sendMail(body: { to: string; subject?: string; text: string }): Promise<MailResponse> {
  return post("/mail/send", body);
}
export async function readMail(id: string): Promise<MailResponse> {
  return post("/mail/read", { id });
}

// === Exp table ===
export interface ExpRow {
  level: number;
  exp: number;
  paramIncrease: string;
  florins: string;
  baseExp: number;
}
export interface ExpTableResponse { table: ExpRow[]; }
export async function getExpTable(): Promise<ExpTableResponse> {
  return get("/exp-table");
}

// === Buffs ===
export interface BuffView {
  name: string;
  value: string;
  duration: string;
  description: string;
  source: string;
}
export interface BuffsResponse { buffs: BuffView[]; }
export async function getBuffs(): Promise<BuffsResponse> {
  return get("/buffs");
}

// === Zayavka (fight applications) ===
export interface ZayavkaApp {
  id: string;
  by: string;
  level: number;
  type: string;
  teamSize?: number;
  comment?: string;
  minLevel?: number;
  maxLevel?: number;
  timeout?: number;
}
export interface ZayavkaResponse { applications: ZayavkaApp[]; }
export async function getZayavka(): Promise<ZayavkaResponse> {
  return get("/zayavka");
}
export async function createZayavka(body: Record<string, unknown>): Promise<ZayavkaResponse> {
  return post("/zayavka/create", body);
}
export async function joinZayavka(id: string): Promise<ZayavkaResponse> {
  return post("/zayavka/join", { id });
}

// === NPC ===
export interface NpcInfo {
  id: string;
  name: string;
  type: string;
  text?: string;
  dialog?: string;
  actions?: { id: string; label: string }[];
}
export interface NpcListResponse { npcs: NpcInfo[]; }
export async function getNpcList(): Promise<NpcListResponse> {
  return get("/npc");
}
export async function getNpc(id: string): Promise<NpcInfo> {
  return get(`/npc/${encodeURIComponent(id)}`);
}
export async function postNpc(id: string, body: Record<string, unknown>): Promise<NpcInfo> {
  return post(`/npc/${encodeURIComponent(id)}`, body);
}

// === Craft ===
export interface CraftRecipeView {
  id: string;
  label: string;
  result: string;
  resultName?: string;
  resultQty: number;
  inputs: { defId: string; name?: string; qty: number }[];
}
export interface CraftResponse { recipes: CraftRecipeView[]; }
export async function getCraft(): Promise<CraftResponse> {
  return get("/craft");
}

// === Abilities ===
export interface AbilityView { id: string; name: string; cls: string; levelReq: number; manaCost: number; kind: string; description: string; }
export async function getAbilities(): Promise<{ abilities: AbilityView[] }> {
  return get("/abilities");
}

// === Enchant / Repair ===
export async function enchantItem(uid: string): Promise<unknown> {
  return post("/item/enchant", { uid });
}
export async function repairItem(uid: string): Promise<unknown> {
  return post("/item/repair", { uid });
}

// === Pets ===
export interface PetView { id: string; name: string; type: string; level: number; fed: boolean; }
export async function getPets(): Promise<{ pets: PetView[] }> {
  return get("/pets");
}
export async function feedPet(id: string): Promise<{ pets: PetView[] }> {
  return post("/pets/feed", { id });
}

// === Clan ===
export interface ClanView { id: string; name: string; leader: string; members: string[]; }
export async function getClan(): Promise<{ clan: ClanView | null }> {
  return get("/clan");
}
export async function createClan(name: string): Promise<{ clan: ClanView }> {
  return post("/clan/create", { name });
}

// === Market ===
export interface MarketListing { id: string; sellerName: string; defId: string; price: number; at: number; }
export async function getMarket(): Promise<{ listings: MarketListing[] }> {
  return get("/market");
}
export async function sellOnMarket(uid: string, price: number): Promise<unknown> {
  return post("/market/sell", { uid, price });
}
export async function buyOnMarket(id: string): Promise<unknown> {
  return post("/market/buy", { id });
}

// === Locator ===
export interface LocatorPlayer { name: string; level: number; align: string; class: string; city: string; online: boolean; }
export async function getLocator(params: { name?: string; onlineOnly?: boolean; minLevel?: number; maxLevel?: number; align?: string }): Promise<{ players: LocatorPlayer[] }> {
  const q = new URLSearchParams();
  if (params.name) q.set("name", params.name);
  if (params.onlineOnly) q.set("onlineOnly", "true");
  if (params.minLevel !== undefined) q.set("minLevel", String(params.minLevel));
  if (params.maxLevel !== undefined) q.set("maxLevel", String(params.maxLevel));
  if (params.align) q.set("align", params.align);
  return get(`/locator?${q.toString()}`);
}

// === Map ===
export interface MapLocation { id: string; name: string; type: string; onlineCount: number; }
export async function getFullMap(): Promise<{ character: unknown; locations: MapLocation[]; totalOnline: number; cityOwner: string }> {
  return get("/map/full");
}
