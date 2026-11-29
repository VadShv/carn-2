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
export async function getZayavka(): Promise<unknown> {
  return get("/zayavka");
}
export async function createZayavka(body: unknown): Promise<unknown> {
  return post("/zayavka/create", body);
}
export async function joinZayavka(id: string): Promise<unknown> {
  return post("/zayavka/join", { id });
}
export async function getBank(): Promise<unknown> {
  return get("/bank");
}
export async function getStats(): Promise<unknown> {
  return get("/stats");
}
export async function getSettings(): Promise<unknown> {
  return get("/settings");
}
export async function getNpc(): Promise<unknown> {
  return get("/npc");
}
export async function getQuestbook(): Promise<unknown> {
  return get("/questbook");
}
