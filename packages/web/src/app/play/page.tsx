"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ClientMessage } from "@carnage/shared";
import { clearToken, getToken } from "@/lib/api";
import { useGame } from "@/lib/useGame";
import { CharacterSheet } from "@/components/CharacterSheet";
import { Inventory } from "@/components/Inventory";
import { LocationView } from "@/components/LocationView";
import { BattlePanel } from "@/components/BattlePanel";
import { ChatPanel } from "@/components/ChatPanel";
import { EquipSlots } from "@/components/EquipSlots";
import { OnlineList } from "@/components/OnlineList";
import { TopMenu, type TabId } from "@/components/TopMenu";
import { BankView } from "@/components/BankView";
import { SettingsView } from "@/components/SettingsView";

export default function PlayPage() {
  const router = useRouter();
  const { state, send, clearNotice } = useGame();
  const [tab, setTab] = useState<TabId>("location");

  useEffect(() => {
    if (!getToken()) router.replace("/");
  }, [router]);

  if (!state.character) {
    return (
      <div style={{ margin: 40 }} className="col">
        <div className="panel">
          {state.error ? (
            <span className="bad">{state.error}</span>
          ) : (
            "Подключение к миру..."
          )}
          <div style={{ marginTop: 10 }}>
            <button
              onClick={() => {
                clearToken();
                router.replace("/");
              }}
            >
              На страницу входа
            </button>
          </div>
        </div>
      </div>
    );
  }

  const c = state.character;
  const inShop = state.location === "shop";

  function logout() {
    clearToken();
    router.replace("/");
  }

  function challengeAction(accept: boolean) {
    if (!state.pendingChallenge) return;
    const m: ClientMessage = accept
      ? { t: "accept", challengeId: state.pendingChallenge.challengeId }
      : { t: "decline", challengeId: state.pendingChallenge.challengeId };
    send(m);
  }

  return (
    <div className="play-grid">
      <TopMenu active={tab} onSelect={setTab} connected={state.connected} onLogout={logout} />

      {state.notice && (
        <div
          className="notice"
          style={{ gridColumn: "1 / -1", gridRow: 1, marginTop: 34, position: "fixed", left: 0, right: 0, maxWidth: 1280, margin: "34px auto 0", marginLeft: "50%", transform: "translateX(-50%)", zIndex: 10 }}
        >
          <span>{state.notice}</span>
          <button onClick={clearNotice}>×</button>
        </div>
      )}

      {state.pendingChallenge && (
        <div
          className="challenge"
          style={{ gridColumn: "1 / -1", position: "fixed", top: 40, left: "50%", transform: "translateX(-50%)", zIndex: 10, maxWidth: 500 }}
        >
          <b>{state.pendingChallenge.by.name}</b> [{state.pendingChallenge.by.level}] вызывает вас
          на поединок!
          <div style={{ marginTop: 6 }} className="row">
            <button onClick={() => challengeAction(true)}>Принять</button>
            <button onClick={() => challengeAction(false)}>Отказать</button>
          </div>
        </div>
      )}

      {/* Left: character view with equipment slots */}
      <div className="area-left col">
        <EquipSlots character={c} inventory={state.inventory} send={send} />
      </div>

      {/* Center: main content area */}
      <div className="area-center col">
        {state.battle ? (
          <BattlePanel battle={state.battle} battleLog={state.battleLog} send={send} />
        ) : tab === "location" ? (
          <LocationView
            locationId={state.location}
            online={state.online}
            cooldowns={state.cooldowns}
            character={c}
            inventory={state.inventory}
            send={send}
          />
        ) : tab === "inventory" ? (
          <Inventory inventory={state.inventory} send={send} inShop={inShop} />
        ) : tab === "bank" ? (
          <BankView character={c} send={send} />
        ) : tab === "settings" ? (
          <SettingsView />
        ) : tab === "stats" ? (
          <CharacterSheet character={c} inventory={state.inventory} />
        ) : tab === "zayavka" ? (
          <div className="panel">
            <h3>Поединки</h3>
            <div className="muted" style={{ marginBottom: 8 }}>
              Вызовите игрока на дуэль или начните тренировочный бой.
            </div>
            <button onClick={() => send({ t: "botFight" })}>
              Тренировочный бой с ботом
            </button>
            <h3 style={{ marginTop: 10 }}>Доступные противники</h3>
            <table className="stat-table">
              <tbody>
                {state.online
                  .filter((p) => p.id !== c.id)
                  .map((p) => (
                    <tr key={p.id}>
                      <td className="val">
                        {p.name} [{p.level}]
                      </td>
                      <td style={{ width: 70 }}>
                        <button onClick={() => send({ t: "challenge", targetId: p.id })}>
                          вызов
                        </button>
                      </td>
                    </tr>
                  ))}
                {state.online.length <= 1 && (
                  <tr>
                    <td className="muted">никого нет</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : tab === "questbook" ? (
          <div className="panel">
            <h3>Задания</h3>
            <div className="muted">Заданий пока нет. Исследуйте мир Карнажа!</div>
          </div>
        ) : null}
      </div>

      {/* Right: stats + online */}
      <div className="area-right col">
        <CharacterSheet character={c} inventory={state.inventory} />
        <OnlineList online={state.online} selfId={c.id} send={send} />
      </div>

      {/* Bottom: chat */}
      <div className="area-chat">
        <ChatPanel chat={state.chat} send={send} />
      </div>
    </div>
  );
}
