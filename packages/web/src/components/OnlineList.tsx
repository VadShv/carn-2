"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ClientMessage, PlayerView } from "@carnage/shared";
import { location } from "@carnage/shared";

type CtxAction =
  | "talk"
  | "say"
  | "whisper"
  | "info"
  | "copy"
  | "throwPie"
  | "throwSnow"
  | "interfere"
  | "attack"
  | "leaveQueue"
  | "contact"
  | "ignore"
  | "unignore"
  | "watch";

const ACTION_LABEL: Record<CtxAction, string> = {
  talk: "Поговорить",
  say: "Сказать",
  whisper: "Шепнуть",
  info: "Информация",
  copy: "Копировать имя",
  throwPie: "Кинуть тортом",
  throwSnow: "Кинуть снежком",
  interfere: "Вмешаться",
  attack: "Напасть",
  leaveQueue: "Выйти из очереди",
  contact: "В контакты",
  ignore: "В игнор",
  unignore: "Из игнора",
  watch: "Посмотреть бой",
};

const ACTION_ORDER: CtxAction[] = [
  "talk",
  "say",
  "whisper",
  "info",
  "copy",
  "throwPie",
  "throwSnow",
  "interfere",
  "attack",
  "leaveQueue",
  "contact",
  "ignore",
  "unignore",
  "watch",
];

function locName(id: string): string {
  return location(id)?.name ?? id;
}

export function OnlineList({
  online,
  selfId,
  send,
  onProfile,
  onWhisper,
}: {
  online: PlayerView[];
  selfId?: string;
  send: (m: ClientMessage) => void;
  onProfile?: (id: string) => void;
  onWhisper?: (name: string) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [auto, setAuto] = useState(false);
  const [closed, setClosed] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const groups = useMemo(() => {
    const m = new Map<string, PlayerView[]>();
    for (const p of online) {
      const arr = m.get(p.locationId);
      if (arr) arr.push(p);
      else m.set(p.locationId, [p]);
    }
    return Array.from(m.entries());
  }, [online]);

  useEffect(() => {
    if (!openId) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenId(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [openId]);

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => send({ t: "who" }), 10000);
    return () => clearInterval(id);
  }, [auto, send]);

  function runAction(p: PlayerView, action: CtxAction) {
    setOpenId(null);
    setNotice(null);
    switch (action) {
      case "talk":
      case "say":
      case "whisper":
        if (onWhisper) onWhisper(p.name);
        else setNotice("Личное сообщение: функция в разработке");
        break;
      case "info":
        if (onProfile) onProfile(p.id);
        else setNotice("функция в разработке");
        break;
      case "copy":
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          navigator.clipboard.writeText(p.name).catch(() => {});
        }
        setNotice(`Имя скопировано: ${p.name}`);
        break;
      case "attack":
        send({ t: "challenge", targetId: p.id });
        break;
      default:
        setNotice("функция в разработке");
        break;
    }
  }

  function refresh() {
    send({ t: "who" });
  }

  return (
    <div className="panel">
      <div className="row" style={{ alignItems: "center", marginBottom: 4 }}>
        <h3 style={{ margin: 0, border: "none", paddingBottom: 0 }}>Online ({online.length})</h3>
        <label style={{ marginLeft: "auto", fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          авто
        </label>
      </div>
      {notice && (
        <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>
          {notice}
        </div>
      )}
      {!closed && (
        <>
          <ul className="online-list">
            {groups.map(([locId, players]) => (
              <li key={locId} style={{ listStyle: "none", margin: 0, padding: 0 }}>
                <div className="muted" style={{ fontSize: 11, fontWeight: "bold", marginTop: 4, marginBottom: 2 }}>
                  {locName(locId)} ({players.length})
                </div>
                <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {players.map((p) => {
                    const isSelf = p.id === selfId;
                    const open = openId === p.id;
                    return (
                      <li key={p.id} style={{ position: "relative" }}>
                        <span style={{ flex: 1 }} onClick={() => !isSelf && setOpenId(open ? null : p.id)}>
                          {onProfile && !isSelf ? (
                            <a onClick={() => onProfile(p.id)} style={{ cursor: "pointer" }}>
                              <b>{p.name}</b>
                            </a>
                          ) : (
                            <b className={isSelf ? "accent" : undefined}>{p.name}</b>
                          )}{" "}
                          <span className="lvl">[{p.level}]</span>
                        </span>
                        {!isSelf && (
                          <button
                            style={{ padding: "1px 5px", fontSize: 10 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenId(open ? null : p.id);
                            }}
                            title="Действия"
                          >
                            ⋮
                          </button>
                        )}
                        {open && !isSelf && (
                          <div
                            ref={menuRef}
                            style={{
                              position: "absolute",
                              top: "100%",
                              right: 0,
                              zIndex: 20,
                              minWidth: 130,
                              background: "var(--panel2)",
                              border: "1px solid var(--accent2)",
                              borderRadius: 3,
                              padding: 2,
                              boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
                            }}
                          >
                            {ACTION_ORDER.map((a) => (
                              <div
                                key={a}
                                onClick={() => runAction(p, a)}
                                style={{
                                  padding: "3px 8px",
                                  fontSize: 11,
                                  cursor: "pointer",
                                  borderRadius: 2,
                                  color: a === "attack" ? "var(--bad)" : "var(--text)",
                                  whiteSpace: "nowrap",
                                }}
                                onMouseEnter={(e) => {
                                  (e.currentTarget as HTMLDivElement).style.background = "#3a3026";
                                }}
                                onMouseLeave={(e) => {
                                  (e.currentTarget as HTMLDivElement).style.background = "transparent";
                                }}
                              >
                                {ACTION_LABEL[a]}
                              </div>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
            {online.length === 0 && <li className="muted">никого нет</li>}
          </ul>
          <div className="row" style={{ marginTop: 4 }}>
            <button style={{ padding: "2px 8px", fontSize: 11 }} onClick={refresh}>
              Обновить
            </button>
            <button style={{ padding: "2px 8px", fontSize: 11 }} onClick={() => setClosed(true)}>
              Закрыть
            </button>
          </div>
        </>
      )}
      {closed && (
        <button style={{ marginTop: 4, padding: "2px 8px", fontSize: 11 }} onClick={() => setClosed(false)}>
          Открыть
        </button>
      )}
    </div>
  );
}
