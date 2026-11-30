import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import type { ClientMessage, ServerMessage } from "@carnage/shared";
import { verifyToken } from "./auth.js";
import * as db from "./db-factory.js";
import { GameWorld, type Session } from "./world.js";

export function attachWs(server: http.Server, world: GameWorld) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", async (ws: WebSocket, req) => {
    const url = new URL(req.url ?? "", "http://localhost");
    const token = url.searchParams.get("token");
    const payload = token ? verifyToken(token) : null;
    if (!payload) {
      ws.close(4001, "unauthorized");
      return;
    }
    const character = await db.getCharacterByAccount(payload.accountId);
    if (!character) {
      ws.close(4002, "no character");
      return;
    }
    const inventory = await db.getInventory(character.id);
    const send = (m: ServerMessage) => {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m));
    };
    const session: Session = { ws, character, inventory, battleId: null, send };

    await world.join(session);

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString()) as ClientMessage;
        world.handle(session, msg).catch((e) => send({ t: "error", msg: String(e) }));
      } catch {
        send({ t: "error", msg: "bad message" });
      }
    });

    ws.on("close", () => world.leave(character.id));
  });
}
