"use client";
import { useState } from "react";
import { getLocator, type LocatorPlayer } from "@/lib/api";

const CATEGORIES = ["Поиск", "Наемники", "Лекари", "Священники", "Торговцы", "Наставники"];
const ALIGNS = ["-", "без склонности", "тьма", "свет", "хаос", "порядок"];

export function LocatorView() {
  const [cat, setCat] = useState("Поиск");
  const [name, setName] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [minLevel, setMinLevel] = useState("");
  const [maxLevel, setMaxLevel] = useState("");
  const [align, setAlign] = useState("-");
  const [results, setResults] = useState<LocatorPlayer[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setSearched(true);
    try {
      const r = await getLocator({ name, onlineOnly, minLevel: minLevel ? Number(minLevel) : undefined, maxLevel: maxLevel ? Number(maxLevel) : undefined, align: align === "-" ? undefined : align });
      setResults(r.players);
    } catch { setResults([]); }
    finally { setLoading(false); }
  }

  return (
    <div className="panel">
      <h3>Локатор</h3>
      <div className="row" style={{ marginBottom: 8, flexWrap: "wrap" }}>
        {CATEGORIES.map((c) => (
          <button key={c} className={cat === c ? "active" : ""} onClick={() => setCat(c)} style={{ fontSize: 11 }}>{c}</button>
        ))}
      </div>
      <form onSubmit={search} className="col">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя персонажа" />
        <div className="row" style={{ alignItems: "center", flexWrap: "wrap" }}>
          <label className="muted" style={{ fontSize: 11 }}>
            <input type="checkbox" checked={onlineOnly} onChange={(e) => setOnlineOnly(e.target.checked)} /> только в сети
          </label>
        </div>
        <div className="row" style={{ gap: 4 }}>
          <select value={minLevel} onChange={(e) => setMinLevel(e.target.value)}>
            <option value="">Ур. от</option>
            {Array.from({ length: 30 }, (_, i) => <option key={i} value={i}>{i}</option>)}
          </select>
          <select value={maxLevel} onChange={(e) => setMaxLevel(e.target.value)}>
            <option value="">до</option>
            {Array.from({ length: 30 }, (_, i) => <option key={i} value={i}>{i}</option>)}
          </select>
          <select value={align} onChange={(e) => setAlign(e.target.value)}>
            {ALIGNS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <button type="submit" disabled={loading}>Поиск</button>
        </div>
      </form>
      {searched && (
        <table className="stat-table" style={{ marginTop: 8 }}>
          <thead><tr><th className="muted">Имя</th><th className="muted">Ур.</th><th className="muted">Класс</th><th className="muted">Склонность</th><th className="muted">Город</th></tr></thead>
          <tbody>
            {results.map((p) => (
              <tr key={p.name}>
                <td className="val accent">{p.name}</td>
                <td className="val">{p.level}</td>
                <td className="muted">{p.class}</td>
                <td className="muted">{p.align}</td>
                <td className="muted">{p.city}</td>
              </tr>
            ))}
            {results.length === 0 && <tr><td className="muted">никого не найдено</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}
