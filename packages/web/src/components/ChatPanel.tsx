"use client";
import { useEffect, useRef, useState } from "react";
import type { ClientMessage } from "@carnage/shared";
import { location } from "@carnage/shared";

const CHANNELS = ["main", "clan", "guild"] as const;
const CHANNEL_LABEL: Record<string, string> = {
  main: "Главный",
  clan: "Клан",
  guild: "Гильдия",
};

const WELCOME_MSG = "Добро пожаловать в город Лютеция игры «Carnage»!";

const MSG_ACTIONS = ["Спам!", "Пожаловаться", "Закрыть"] as const;

interface ChatMsg {
  author: string;
  text: string;
  at: number;
  channel?: string;
}

export function ChatPanel({
  chat,
  send,
  whisperTo,
  onWhisperDone,
  locationId,
}: {
  chat: ChatMsg[];
  send: (m: ClientMessage) => void;
  whisperTo?: string | null;
  onWhisperDone?: () => void;
  locationId?: string;
}) {
  const [text, setText] = useState("");
  const [channel, setChannel] = useState<string>("main");
  const [openMsg, setOpenMsg] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [chat]);

  useEffect(() => {
    if (whisperTo) {
      setText(`to [${whisperTo}]: `);
      onWhisperDone?.();
      inputRef.current?.focus();
    }
  }, [whisperTo, onWhisperDone]);

  useEffect(() => {
    if (openMsg === null) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMsg(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [openMsg]);

  function fmtTime(at: number): string {
    const d = new Date(at);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function runMsgAction() {
    setOpenMsg(null);
    setNotice("функция в разработке");
  }

  const locHeader = locationId ? location(locationId)?.name ?? locationId : null;

  return (
    <div className="panel" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div className="row" style={{ alignItems: "center", marginBottom: 4 }}>
        <h3 style={{ margin: 0, border: "none", paddingBottom: 0 }}>Чат</h3>
        <div className="row" style={{ marginLeft: "auto" }}>
          {CHANNELS.map((ch) => (
            <button
              key={ch}
              className={channel === ch ? "active" : ""}
              style={{
                padding: "2px 8px",
                fontSize: 11,
                borderColor: channel === ch ? "var(--accent)" : undefined,
              }}
              onClick={() => setChannel(ch)}
            >
              {CHANNEL_LABEL[ch]}
            </button>
          ))}
        </div>
      </div>
      {notice && (
        <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>
          {notice}
        </div>
      )}
      <div className="log" ref={logRef} style={{ flex: 1, maxHeight: "none" }}>
        <div className="chat-msg sys">
          <span className="author">Система:</span> {WELCOME_MSG}
        </div>
        {locHeader && (
          <div className="chat-msg sys" style={{ textAlign: "center", marginTop: 4 }}>
            === {locHeader} ===
          </div>
        )}
        {chat.map((m, i) => (
          <div
            key={i}
            className="chat-msg"
            style={{ position: "relative" }}
            onContextMenu={(e) => {
              e.preventDefault();
              setOpenMsg(i);
            }}
          >
            <span className="time">{fmtTime(m.at)}</span>
            <span className="author">{m.author}:</span> {m.text}
            <button
              style={{ padding: "0 4px", fontSize: 10, marginLeft: 4 }}
              onClick={(e) => {
                e.stopPropagation();
                setOpenMsg(openMsg === i ? null : i);
              }}
              title="Действия"
            >
              ⋮
            </button>
            {openMsg === i && (
              <div
                ref={menuRef}
                style={{
                  position: "absolute",
                  top: "100%",
                  right: 0,
                  zIndex: 20,
                  minWidth: 120,
                  background: "var(--panel2)",
                  border: "1px solid var(--accent2)",
                  borderRadius: 3,
                  padding: 2,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
                }}
              >
                {MSG_ACTIONS.map((a) => (
                  <div
                    key={a}
                    onClick={() => runMsgAction()}
                    style={{
                      padding: "3px 8px",
                      fontSize: 11,
                      cursor: "pointer",
                      borderRadius: 2,
                      whiteSpace: "nowrap",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLDivElement).style.background = "#3a3026";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLDivElement).style.background = "transparent";
                    }}
                  >
                    {a}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) {
            send({ t: "chat", text });
            setText("");
          }
        }}
        className="chat-input"
        style={{ marginTop: 4 }}
      >
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={`Сказать в канал «${CHANNEL_LABEL[channel]}»…`}
        />
        <button type="submit">сказать</button>
      </form>
    </div>
  );
}
