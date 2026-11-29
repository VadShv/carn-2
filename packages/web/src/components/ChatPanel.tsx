"use client";
import { useEffect, useRef, useState } from "react";
import type { ClientMessage } from "@carnage/shared";

const CHANNELS = ["loc", "trade", "help", "clan"] as const;
const CHANNEL_LABEL: Record<string, string> = {
  loc: "Локация",
  trade: "Торговля",
  help: "Помощь",
  clan: "Клан",
};

interface ChatMsg {
  author: string;
  text: string;
  at: number;
  channel?: string;
}

export function ChatPanel({
  chat,
  send,
}: {
  chat: ChatMsg[];
  send: (m: ClientMessage) => void;
}) {
  const [text, setText] = useState("");
  const [channel, setChannel] = useState<string>("loc");
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [chat]);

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
        {chat.map((m, i) => (
          <div key={i} className="chat-msg">
            <span className="time">{fmtTime(m.at)}</span>
            <span className="author">{m.author}:</span> {m.text}
          </div>
        ))}
        {chat.length === 0 && <div className="muted">тишина...</div>}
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
