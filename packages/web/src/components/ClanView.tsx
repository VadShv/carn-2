"use client";
import { useState } from "react";
import { useApi } from "@/lib/useApi";
import { getClan, createClan, type ClanView } from "@/lib/api";

export function ClanView() {
  const { data, loading, error, reload } = useApi(() => getClan());
  const clan: ClanView | null = data?.clan ?? null;
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name) return;
    setBusy(true); setNotice(null);
    try { await createClan(name); setNotice("Клан создан."); setName(""); reload(); }
    catch (e) { setNotice(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  return (
    <div className="panel">
      <h3>Клан</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {notice && <div className="accent">{notice}</div>}
      {!loading && !error && clan && (
        <div>
          <div className="accent" style={{ fontSize: 15, marginBottom: 4 }}>{clan.name}</div>
          <div className="muted">Лидер: {clan.leader}</div>
          <div className="muted">Участников: {clan.members.length}</div>
          <ul className="online-list">
            {clan.members.map((m) => <li key={m}><span className="nick">{m}</span></li>)}
          </ul>
        </div>
      )}
      {!loading && !error && !clan && (
        <form onSubmit={create} className="col">
          <div className="muted">Вы не состоите в клане.</div>
          <input placeholder="Название клана" value={name} onChange={(e) => setName(e.target.value)} />
          <button disabled={busy}>Создать клан</button>
        </form>
      )}
    </div>
  );
}
