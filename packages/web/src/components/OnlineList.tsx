"use client";
import type { ClientMessage, PlayerView } from "@carnage/shared";

export function OnlineList({
  online,
  selfId,
  send,
  onProfile,
}: {
  online: PlayerView[];
  selfId?: string;
  send: (m: ClientMessage) => void;
  onProfile?: (id: string) => void;
}) {
  return (
    <div className="panel">
      <h3>Онлайн ({online.length})</h3>
      <ul className="online-list">
        {online.map((p) => {
          const isSelf = p.id === selfId;
          return (
            <li key={p.id}>
              <span style={{ flex: 1 }}>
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
                  onClick={() => send({ t: "challenge", targetId: p.id })}
                  title="Вызвать на поединок"
                >
                  ⚔
                </button>
              )}
            </li>
          );
        })}
        {online.length === 0 && <li className="muted">никого нет</li>}
      </ul>
    </div>
  );
}
