"use client";
import { useEffect, useRef, useState } from "react";
import type { ClientMessage } from "@carnage/shared";

const CHANNELS = ["main", "clan", "city"] as const;
const CHANNEL_LABEL: Record<string, string> = {
  main: "Главный",
  clan: "Клан",
  city: "Городской",
};

const WELCOME_MSG = "Добро пожаловать в город Лютеция игры «Carnage»!";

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
}: {
  chat: ChatMsg[];
  send: (m: ClientMessage) => void;
  whisperTo?: string | null;
  onWhisperDone?: () => void;
}) {
  const [text, setText] = useState("");
  const [channel, setChannel] = useState<string>("loc");
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  function fmtTime(at: number): string {
    const d = new Date(at);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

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
      <div className="log" ref={logRef} style={{ flex: 1, maxHeight: "none" }}>
        <div className="chat-msg sys">
          <span className="author">Система:</span> {WELCOME_MSG}
        </div>
        {chat.map((m, i) => (
          <div key={i} className="chat-msg">
            <span className="time">{fmtTime(m.at)}</span>
            <span className="author">{m.author}:</span> {m.text}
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
