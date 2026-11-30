"use client";
import { getBuffs, type BuffView } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function BuffsTable() {
  const { data, loading, error } = useApi(() => getBuffs());
  const buffs: BuffView[] = data?.buffs ?? [];

  return (
    <div className="panel">
      <h3>Бафы</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <thead>
            <tr>
              <th className="muted">Название</th>
              <th className="muted">Значение</th>
              <th className="muted">Время действия</th>
              <th className="muted">Описание</th>
              <th className="muted">Источник</th>
            </tr>
          </thead>
          <tbody>
            {buffs.map((b) => (
              <tr key={b.name}>
                <td className="val accent">{b.name}</td>
                <td className="val">{b.value}</td>
                <td className="val">{b.duration}</td>
                <td>{b.description}</td>
                <td className="muted">{b.source}</td>
              </tr>
            ))}
            {buffs.length === 0 && (
              <tr><td className="muted">Нет активных бафов.</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
