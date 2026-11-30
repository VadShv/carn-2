"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  BattleView,
  Character,
  ClientMessage,
  CombatLogEntry,
  InventoryItem,
  PlayerView,
  ServerMessage,
} from "@carnage/shared";
import { getToken, WS_URL } from "./api";

export interface PendingChallenge {
  challengeId: string;
  by: PlayerView;
}

export interface GameState {
  connected: boolean;
  error: string | null;
  character: Character | null;
  inventory: InventoryItem[];
  location: string;
  online: PlayerView[];
  chat: { author: string; text: string; at: number; channel?: string }[];
  cooldowns: { node: string; until: number }[];
  battle: BattleView | null;
  battleLog: CombatLogEntry[];
  pendingChallenge: PendingChallenge | null;
  notice: string | null;
}

const initial: GameState = {
  connected: false, error: null, character: null, inventory: [], location: "training_hall",
  online: [], chat: [], cooldowns: [], battle: null, battleLog: [], pendingChallenge: null, notice: null,
};

export function useGame() {
  const [state, setState] = useState<GameState>(initial);
  const wsRef = useRef<WebSocket | null>(null);
  const sendRef = useRef<(m: ClientMessage) => void>(() => {});

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    let disposed = false;

    const apply = (msg: ServerMessage) => {
      setState((s) => {
        switch (msg.t) {
          case "hello":
            return { ...s, character: msg.character, inventory: msg.inventory, location: msg.location, online: msg.online, cooldowns: msg.gatherCooldowns };
          case "character": return { ...s, character: msg.character };
          case "inventory": return { ...s, inventory: msg.inventory };
          case "location": return { ...s, location: msg.location, online: msg.online };
          case "gatherResult": return { ...s, notice: `Получено: ${msg.amount} ${msg.yields}.` };
          case "cooldowns": return { ...s, cooldowns: msg.cooldowns };
          case "chat": return { ...s, chat: [...s.chat.slice(-150), { author: msg.author, text: msg.text, at: msg.at }] };
          case "online": return { ...s, online: msg.players };
          case "challenged": return { ...s, pendingChallenge: { challengeId: msg.challengeId, by: msg.by } };
          case "challengeResolved": return { ...s, pendingChallenge: null, notice: msg.accepted ? "Бой начался!" : "Вызов отклонён." };
          case "battleStart": return { ...s, battle: msg.battle, battleLog: [], pendingChallenge: null };
          case "battleUpdate": return { ...s, battle: msg.battle, battleLog: msg.log.length ? [...s.battleLog, ...msg.log] : s.battleLog };
          case "battleEnd": return { ...s, battle: null, battleLog: [], character: msg.character, notice: msg.teamWin >= 0 ? `Бой окончен. Команда ${msg.teamWin} победила. +${msg.expGain} опыта.` : "Бой окончен вничью." };
          case "error": return { ...s, notice: msg.msg };
          default: return s;
        }
      });
    };

    const ws = new WebSocket(`${WS_URL}/ws?token=${encodeURIComponent(token)}`);
    wsRef.current = ws;

    ws.onopen = () => { if (!disposed) setState((s) => ({ ...s, connected: true, error: null })); };
    ws.onmessage = (ev) => {
      try { apply(JSON.parse(ev.data as string) as ServerMessage); } catch { /* bad msg */ }
    };
    ws.onclose = () => { if (!disposed) setState((s) => ({ ...s, connected: false })); };
    ws.onerror = () => { if (!disposed) setState((s) => ({ ...s, error: "Нет связи с сервером." })); };

    sendRef.current = (m: ClientMessage) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
    };

    return () => {
      disposed = true;
      ws.close();
      wsRef.current = null;
      sendRef.current = () => {};
    };
  }, []);

  const send = useCallback((m: ClientMessage) => sendRef.current(m), []);
  const clearNotice = useCallback(() => setState((s) => ({ ...s, notice: null })), []);
  return { state, send, clearNotice };
}
