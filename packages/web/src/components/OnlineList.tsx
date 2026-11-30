"use client";
import { useEffect, useRef, useState } from "react";
import type { ClientMessage, PlayerView } from "@carnage/shared";

type CtxAction =
  | "talk"
  | "say"
  | "whisper"
  | "info"
  | "copy"
  | "interfere"
  | "attack"
  | "contact"
  | "ignore"
  | "watch";

const ACTION_LABEL: Record<CtxAction, string> = {
  talk: "Поговорить",
  say: "Сказать",
  whisper: "Шепнуть",
  info: "Информация",
  copy: "Копировать имя",
  interfere: "Вмешаться",
  attack: "Напасть",
  contact: "В контакты",
  ignore: "В игнор",
  watch: "Посмотреть бой",
};

const ACTION_ORDER: CtxAction[] = [
  "talk",
  "say",
  "whisper",
  "info",
  "copy",
  "interfere",
  "attack",
  "contact",
  "ignore",
  "watch",
];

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
  const menuRef = useRef<HTMLDivElement | null>(null);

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

  function runAction(p: PlayerView, action: CtxAction) {
    setOpenId(null);
    setNotice(null);
    switch (action) {
      case "talk":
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

  return (
    <div className="panel">
      <h3>Онлайн ({online.length})</h3>
      {notice && (
        <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>
          {notice}
        </div>
      )}
      <ul className="online-list">
        {online.map((p) => {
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
        {online.length === 0 && <li className="muted">никого нет</li>}
      </ul>
    </div>
  );
}
