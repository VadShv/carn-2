"use client";
import { getExpTable } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function ExpTableView() {
  const { data, loading, error } = useApi(() => getExpTable());
  const rows = data?.table ?? [];

  return (
    <div className="panel">
      <h3>Таблица опыта</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <thead>
            <tr>
              <th className="muted" style={{ width: 40 }}>Ур.</th>
              <th className="muted">Опыт уровня</th>
              <th className="muted">Всего</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.level}>
                <td className="val accent">{r.level}</td>
                <td className="val">{r.exp}</td>
                <td className="val">{r.total}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="muted">нет данных</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
