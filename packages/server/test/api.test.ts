import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import WebSocket from "ws";

const PORT = 3999;
const BASE = `http://localhost:${PORT}`;
let proc: ReturnType<typeof spawn>;
let token: string;

before(async () => {
  proc = spawn("npx", ["tsx", "src/index.ts"], {
    env: { ...process.env, PORT: String(PORT), PATH: process.env.PATH! },
    stdio: "pipe",
    cwd: import.meta.dirname + "/..",
  });
  await new Promise<void>((resolve) => {
    proc.stdout!.on("data", (d) => { if (d.toString().includes("http+ws")) resolve(); });
    proc.stderr!.on("data", () => {});
  });
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "test@test.test", password: "test" }),
  });
  const j = await r.json() as { token: string };
  token = j.token;
});

after(() => proc?.kill());

function auth(): Record<string, string> { return { Authorization: `Bearer ${token}` }; }

test("GET /health", async () => {
  const r = await fetch(`${BASE}/health`);
  const j = await r.json() as { ok: boolean };
  assert.equal(j.ok, true);
});

test("GET /api/main", async () => {
  const r = await fetch(`${BASE}/api/main`, { headers: auth() });
  const j = await r.json() as { character: { name: string } };
  assert.equal(j.character.name, "Test001");
});

test("GET /api/char", async () => {
  const r = await fetch(`${BASE}/api/char`, { headers: auth() });
  const j = await r.json() as { derived: { minDmg: number } };
  assert.ok(j.derived.minDmg > 0);
});

test("GET /api/map", async () => {
  const r = await fetch(`${BASE}/api/map`, { headers: auth() });
  const j = await r.json() as { exits: unknown[] };
  assert.ok(Array.isArray(j.exits));
});

test("GET /api/bank", async () => {
  const r = await fetch(`${BASE}/api/bank`, { headers: auth() });
  const j = await r.json() as { gold: number };
  assert.ok(j.gold >= 0);
});

test("POST /api/bank/deposit + withdraw", async () => {
  const d = await fetch(`${BASE}/api/bank/deposit`, { method: "POST", headers: { ...auth(), "Content-Type": "application/json" }, body: JSON.stringify({ amount: 10 }) });
  assert.ok(d.ok);
  const w = await fetch(`${BASE}/api/bank/withdraw`, { method: "POST", headers: { ...auth(), "Content-Type": "application/json" }, body: JSON.stringify({ amount: 10 }) });
  assert.ok(w.ok);
});

test("GET /api/shop", async () => {
  const r = await fetch(`${BASE}/api/shop`, { headers: auth() });
  const j = await r.json() as { items: unknown[] };
  assert.ok(j.items.length > 0);
});

test("GET /api/craft", async () => {
  const r = await fetch(`${BASE}/api/craft`, { headers: auth() });
  const j = await r.json() as { recipes: unknown[] };
  assert.ok(j.recipes.length > 0);
});

test("GET /api/top", async () => {
  const r = await fetch(`${BASE}/api/top`);
  const j = await r.json() as { players: { name: string }[] };
  assert.ok(j.players.some((p) => p.name === "Test001"));
});

test("GET /api/player/:name", async () => {
  const r = await fetch(`${BASE}/api/player/Test001`);
  const j = await r.json() as { character: { name: string } };
  assert.equal(j.character.name, "Test001");
});

test("GET /api/mail", async () => {
  const r = await fetch(`${BASE}/api/mail`, { headers: auth() });
  const j = await r.json() as { messages: unknown[] };
  assert.ok(Array.isArray(j.messages));
});

test("GET /api/exp-table", async () => {
  const r = await fetch(`${BASE}/api/exp-table`);
  const j = await r.json() as { table: { level: number }[] };
  assert.equal(j.table.length, 30);
});

test("GET /api/quests", async () => {
  const r = await fetch(`${BASE}/api/quests`, { headers: auth() });
  assert.ok(r.ok);
});

test("GET /api/zayavka + POST create", async () => {
  const r1 = await fetch(`${BASE}/api/zayavka`, { headers: auth() });
  assert.ok(r1.ok);
  const r2 = await fetch(`${BASE}/api/zayavka`, { method: "POST", headers: { ...auth(), "Content-Type": "application/json" }, body: JSON.stringify({ type: "duel" }) });
  assert.ok(r2.ok);
});

test("GET /api/abilities", async () => {
  const r = await fetch(`${BASE}/api/abilities`, { headers: auth() });
  const j = await r.json() as { abilities: { name: string }[] };
  assert.ok(j.abilities.length > 0);
});

test("GET /api/pets", async () => {
  const r = await fetch(`${BASE}/api/pets`, { headers: auth() });
  const j = await r.json() as { pets: { name: string }[] };
  assert.ok(j.pets.length > 0);
});

test("GET /api/clan", async () => {
  const r = await fetch(`${BASE}/api/clan`, { headers: auth() });
  assert.ok(r.ok);
});

test("GET /api/market", async () => {
  const r = await fetch(`${BASE}/api/market`);
  const j = await r.json() as { listings: unknown[] };
  assert.ok(Array.isArray(j.listings));
});

test("GET /api/locations", async () => {
  const r = await fetch(`${BASE}/api/locations`);
  const j = await r.json() as { locations: Record<string, unknown> };
  assert.ok(Object.keys(j.locations).length > 0);
});

test("GET /api/items", async () => {
  const r = await fetch(`${BASE}/api/items`);
  const j = await r.json() as { items: unknown[] };
  assert.ok(j.items.length > 0);
});

test("Auth: missing token → 401", async () => {
  const r = await fetch(`${BASE}/api/main`);
  assert.equal(r.status, 401);
});

test("Auth: invalid token → 401", async () => {
  const r = await fetch(`${BASE}/api/main`, { headers: { Authorization: "Bearer invalid" } });
  assert.equal(r.status, 401);
});

test("WS: botFight → battleStart → battleAction → battleUpdate", async () => {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws?token=${encodeURIComponent(token)}`);
  const msgs: { t: string }[] = [];
  await new Promise<void>((resolve) => ws.on("open", () => resolve()));
  ws.on("message", (d) => msgs.push(JSON.parse(d.toString())));
  ws.send(JSON.stringify({ t: "botFight" }));
  await new Promise((r) => setTimeout(r, 500));
  assert.ok(msgs.some((m) => m.t === "hello"));
  assert.ok(msgs.some((m) => m.t === "battleStart"));
  ws.send(JSON.stringify({ t: "battleAction", attackZone: 2, blockZones: [1, 3], priems: [] }));
  await new Promise((r) => setTimeout(r, 500));
  assert.ok(msgs.some((m) => m.t === "battleUpdate" || m.t === "battleEnd"));
  ws.close();
});
