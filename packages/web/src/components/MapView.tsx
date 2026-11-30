"use client";
import { useState } from "react";
import type { ClientMessage } from "@carnage/shared";
import { getFullMap, type MapLocation } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function MapView({ send }: { send: (m: ClientMessage) => void }) {
  const { data, loading, error } = useApi(() => getFullMap());
  const locations: MapLocation[] = data?.locations ?? [];
  const totalOnline = data?.totalOnline ?? 0;
  const cityOwner = data?.cityOwner ?? "—";

  return (
    <div className="panel">
      <h3>Карта</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <>
          <div className="muted" style={{ marginBottom: 4 }}>Состояние</div>
          <div style={{ marginBottom: 8 }}>Всего online: <span className="accent">{totalOnline}</span></div>
          <button style={{ marginBottom: 8 }} onClick={() => {}}>Перейти к поединкам</button>
          <div className="muted" style={{ marginBottom: 4 }}>Владелец города: <span className="accent">{cityOwner}</span></div>
          <div className="muted" style={{ marginTop: 8, marginBottom: 4 }}>Перейти:</div>
          <ul className="online-list">
            {locations.map((loc) => (
              <li key={loc.id} onClick={() => send({ t: "move", to: loc.id })} style={{ cursor: "pointer" }}>
                <span className="muted">•</span>
                <span className="val">в {loc.name}</span>
                {loc.onlineCount > 0 && <span className="muted"> ({loc.onlineCount})</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
