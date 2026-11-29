"use client";
import { CLASS_LABEL } from "@carnage/shared";
import { getTop } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function RankingsView({ onProfile }: { onProfile?: (id: string) => void }) {
  const { data, loading, error } = useApi(() => getTop());
  const players = data?.players ?? [];

  return (
    <div className="panel">
      <h3>Рейтинг игроков</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <thead>
            <tr>
              <th className="muted" style={{ width: 30 }}>#</th>
              <th className="muted">Имя</th>
              <th className="muted" style={{ width: 40 }}>Ур.</th>
              <th className="muted" style={{ width: 90 }}>Класс</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p, i) => (
              <tr key={p.id}>
                <td className="val">{i + 1}</td>
                <td className="val">
                  {onProfile ? (
                    <a onClick={() => onProfile(p.id)} style={{ cursor: "pointer" }}>{p.name}</a>
                  ) : (
                    p.name
                  )}
                </td>
                <td className="val">{p.level}</td>
                <td className="val">{CLASS_LABEL[p.class as keyof typeof CLASS_LABEL] ?? p.class}</td>
              </tr>
            ))}
            {players.length === 0 && (
              <tr><td className="muted">никого</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
