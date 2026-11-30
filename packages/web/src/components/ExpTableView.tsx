"use client";
import { getExpTable } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function ExpTableView({ title = "Таблица опыта" }: { title?: string }) {
  const { data, loading, error } = useApi(() => getExpTable());
  const rows = data?.table ?? [];

  return (
    <div className="panel">
      <h3>{title}</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <thead>
            <tr>
              <th className="muted" style={{ width: 40 }}>Уровень</th>
              <th className="muted">Опыт</th>
              <th className="muted">Увеличение параметров (всего)</th>
              <th className="muted">Флорины (всего)</th>
              <th className="muted">Базовый опыт</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.level}>
                <td className="val accent">{r.level}</td>
                <td className="val">{r.exp}</td>
                <td className="val">{r.paramIncrease}</td>
                <td className="val">{r.florins}</td>
                <td className="val">{r.baseExp}</td>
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
