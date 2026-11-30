"use client";
import { useState } from "react";
import { useApi } from "@/lib/useApi";
import { getPets, feedPet, type PetView } from "@/lib/api";

export function PetsView() {
  const { data, loading, error, reload } = useApi(() => getPets());
  const pets: PetView[] = data?.pets ?? [];
  const [notice, setNotice] = useState<string | null>(null);

  async function feed(id: string) {
    setNotice(null);
    try { await feedPet(id); setNotice("Питомец накормлен."); reload(); }
    catch (e) { setNotice(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div className="panel">
      <h3>Питомцы</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {notice && <div className="accent">{notice}</div>}
      {!loading && !error && pets.map((p) => (
        <div key={p.id} className="row" style={{ justifyContent: "space-between", padding: "4px 0", borderBottom: "1px dotted var(--border)" }}>
          <div>
            <span className="accent">{p.name}</span>
            <span className="muted"> · {p.type} · ур.{p.level}</span>
          </div>
          <div>
            {p.fed ? <span className="good">сыт</span> : <button onClick={() => feed(p.id)}>Покормить</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
