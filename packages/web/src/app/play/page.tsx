"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ClientMessage } from "@carnage/shared";
import { deriveStats } from "@carnage/shared";
import { clearToken, getToken } from "@/lib/api";
import { useGame } from "@/lib/useGame";
import { CharacterSheet } from "@/components/CharacterSheet";
import { StatsView } from "@/components/StatsView";
import { Inventory } from "@/components/Inventory";
import { LocationView } from "@/components/LocationView";
import { BattlePanel } from "@/components/BattlePanel";
import { ChatPanel } from "@/components/ChatPanel";
import { EquipSlots } from "@/components/EquipSlots";
import { OnlineList } from "@/components/OnlineList";
import { TopMenu, type TabId } from "@/components/TopMenu";
import { BankView } from "@/components/BankView";
import { SettingsView } from "@/components/SettingsView";
import { ShopView } from "@/components/ShopView";
import { RankingsView } from "@/components/RankingsView";
import { MailView } from "@/components/MailView";
import { QuestbookView } from "@/components/QuestbookView";
import { ExpTableView } from "@/components/ExpTableView";
import { ZayavkaView } from "@/components/ZayavkaView";
import { CraftView } from "@/components/CraftView";
import { NpcDialog } from "@/components/NpcDialog";
import { ProfileView } from "@/components/ProfileView";
import { PetsView } from "@/components/PetsView";
import { ClanView } from "@/components/ClanView";
import { MarketView } from "@/components/MarketView";
import { LocatorView } from "@/components/LocatorView";
import { MapView } from "@/components/MapView";

export default function PlayPage() {
  const router = useRouter();
  const { state, send, clearNotice } = useGame();
  const [tab, setTab] = useState<TabId>("location");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [whisperTo, setWhisperTo] = useState<string | null>(null);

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
  const d = deriveStats(c.base, c.level, state.inventory);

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

      {/* Left: quick access panel + character view with equipment slots */}
      <div className="area-left col">
        <div className="panel">
          <h3>Панель быстрого доступа</h3>
          <table className="stat-table">
            <tbody>
              <tr>
                <td className="label">HP</td>
                <td className="val">
                  {c.hpNow}/{d.hpAll}
                </td>
              </tr>
              <tr>
                <td className="label">PW</td>
                <td className="val">
                  {c.mpNow}/{d.mpAll}
                </td>
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 4, fontSize: 11 }}>
            <a className="muted" style={{ cursor: "pointer" }}>настроить</a>
          </div>
        </div>
        <EquipSlots character={c} inventory={state.inventory} send={send} />
      </div>

      {/* Center: main content area */}
      <div className="area-center col">
        {state.battle ? (
          <BattlePanel battle={state.battle} battleLog={state.battleLog} send={send} />
        ) : tab === "location" ? (
          <>
            <LocationView
              locationId={state.location}
              online={state.online}
              cooldowns={state.cooldowns}
              character={c}
              inventory={state.inventory}
              send={send}
              onOpenTab={setTab}
            />
            <NpcDialog send={send} />
          </>
        ) : tab === "inventory" ? (
          <Inventory inventory={state.inventory} send={send} inShop={inShop} />
        ) : tab === "shop" ? (
          <ShopView character={c} inventory={state.inventory} send={send} />
        ) : tab === "craft" ? (
          <CraftView inventory={state.inventory} send={send} />
        ) : tab === "bank" ? (
          <BankView character={c} send={send} />
        ) : tab === "settings" ? (
          <SettingsView />
        ) : tab === "stats" ? (
          <StatsView character={c} inventory={state.inventory} />
        ) : tab === "info" ? (
          <div className="col">
            <div className="panel">
              <h3>Информация</h3>
              <div className="row wrap" style={{ gap: 6 }}>
                <button onClick={() => setTab("rankings")}>Топ</button>
                <button onClick={() => setTab("mail")}>Почта</button>
                <button onClick={() => setTab("market")}>Рынок</button>
                <button onClick={() => setTab("clan")}>Клан</button>
                <button onClick={() => setTab("pets")}>Питомцы</button>
              </div>
            </div>
            <CharacterSheet character={c} inventory={state.inventory} />
          </div>
        ) : tab === "char" ? (
          <CharacterSheet character={c} inventory={state.inventory} />
        ) : tab === "zayavka" ? (
          <ZayavkaView character={c} online={state.online} send={send} />
        ) : tab === "questbook" ? (
          <QuestbookView character={c} inventory={state.inventory} />
        ) : tab === "rankings" ? (
          <RankingsView onProfile={setProfileId} />
        ) : tab === "mail" ? (
          <MailView />
        ) : tab === "market" ? (
          <MarketView inventory={state.inventory} character={c} />
        ) : tab === "clan" ? (
          <ClanView />
        ) : tab === "pets" ? (
          <PetsView />
        ) : tab === "exp-table" ? (
          <ExpTableView />
        ) : tab === "exp-table-animals" ? (
          <ExpTableView title="Таблица опыта животных" />
        ) : tab === "locator" ? (
          <LocatorView />
        ) : tab === "map" ? (
          <MapView send={send} />
        ) : null}
      </div>

      {/* Right: stats + online */}
      <div className="area-right col">
        <CharacterSheet character={c} inventory={state.inventory} />
        <OnlineList
          online={state.online}
          selfId={c.id}
          send={send}
          onProfile={setProfileId}
          onWhisper={setWhisperTo}
        />
      </div>

      {/* Bottom: chat */}
      <div className="area-chat">
        <ChatPanel
          chat={state.chat}
          send={send}
          whisperTo={whisperTo}
          onWhisperDone={() => setWhisperTo(null)}
          locationId={state.location}
        />
      </div>

      {profileId && (
        <ProfileView id={profileId} onClose={() => setProfileId(null)} />
      )}
    </div>
  );
}
