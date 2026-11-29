"use client";
import { useState } from "react";
import type { BattleView, ClientMessage, CombatLogEntry, HitZone } from "@carnage/shared";
import { ZONE_LABEL } from "@carnage/shared";

const ZONES: HitZone[] = [1, 2, 3, 4];

function HpBar({ now, all }: { now: number; all: number }) {
  const pct = Math.max(0, Math.min(100, (now / Math.max(1, all)) * 100));
  const color = pct > 50 ? "#5a5" : pct > 25 ? "#cc3" : "#c44";
  return (
    <div className="bar bar-hp">
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

const KIND_CLASS: Record<string, string> = {
  crit: "good",
  dead: "bad",
  end: "bad",
  block: "accent",
  parir: "accent",
  dodge: "accent",
};

export function BattlePanel({
  battle,
  battleLog,
  send,
}: {
  battle: BattleView;
  battleLog: CombatLogEntry[];
  send: (m: ClientMessage) => void;
}) {
  const [attackZone, setAttackZone] = useState<HitZone>(2);
  const [blockZones, setBlockZones] = useState<HitZone[]>([1, 2]);
  const you = battle.combatants.find((c) => c.id === battle.youId);
  const acted = !!you?.action;

  function toggleBlock(z: HitZone) {
    setBlockZones((prev) => {
      if (prev.includes(z)) return prev.filter((x) => x !== z);
      if (prev.length >= 2) return [prev[1], z];
      return [...prev, z];
    });
  }

  function submit() {
    send({ t: "battleAction", attackZone, blockZones, priems: [] });
  }

  return (
    <div className="panel">
      <h3>Поединок — раунд {battle.round}</h3>
      <div className="row wrap">
        {battle.combatants.map((c) => (
          <div
            key={c.id}
            className="panel grow"
            style={{ background: "#1c1815", minWidth: 140 }}
          >
            <div style={{ fontWeight: "bold" }}>
              {c.name} {c.isBot && <span className="muted">(бот)</span>}
              <span className={c.alive ? "good" : "bad"} style={{ marginLeft: 4 }}>
                {c.alive ? "" : "†"}
              </span>
            </div>
            <div className="muted">команда {c.team}</div>
            <HpBar now={c.hpNow} all={c.hpAll} />
            <div className="muted mono">
              {c.hpNow}/{c.hpAll}
            </div>
            {c.action && (
              <div className="muted" style={{ fontSize: 10 }}>
                удар: {ZONE_LABEL[c.action.attackZone]} · блок:{" "}
                {c.action.blockZones.map((z) => ZONE_LABEL[z]).join(", ")}
              </div>
            )}
          </div>
        ))}
      </div>

      {!battle.finished && (
        <>
          <div style={{ marginTop: 8 }}>
            <div className="muted">Зона удара:</div>
            <div className="row">
              {ZONES.map((z) => (
                <button
                  key={z}
                  className={`zone-btn ${attackZone === z ? "active" : ""}`}
                  disabled={acted}
                  onClick={() => setAttackZone(z)}
                >
                  {ZONE_LABEL[z]}
                </button>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 6 }}>
            <div className="muted">Блок (до 2 зон):</div>
            <div className="row">
              {ZONES.map((z) => (
                <button
                  key={z}
                  className={`zone-btn ${blockZones.includes(z) ? "active" : ""}`}
                  disabled={acted}
                  onClick={() => toggleBlock(z)}
                >
                  {ZONE_LABEL[z]}
                </button>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 8 }} className="row">
            {acted ? (
              <span className="muted">Ожидание противника...</span>
            ) : (
              <button onClick={submit}>Удар!</button>
            )}
            <button onClick={() => send({ t: "battleLeave" })}>Сбежать</button>
          </div>
        </>
      )}

      {battle.finished && (
        <div className="accent" style={{ marginTop: 8 }}>
          Бой окончен. {battle.teamWin >= 0 ? `Победила команда ${battle.teamWin}.` : "Ничья."}
        </div>
      )}

      <h3 style={{ marginTop: 10 }}>Лог боя</h3>
      <div className="log">
        {battleLog.map((l, i) => (
          <div key={i} className={KIND_CLASS[l.kind] ?? ""}>
            <span className="muted">[{l.round}]</span> {l.msg}
          </div>
        ))}
        {battleLog.length === 0 && <div className="muted">бой ещё не начался...</div>}
      </div>
    </div>
  );
}
