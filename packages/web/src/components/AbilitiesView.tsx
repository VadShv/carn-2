"use client";
import { useApi } from "@/lib/useApi";
import { getAbilities, type AbilityView } from "@/lib/api";

export function AbilitiesView({ classId, level }: { classId: string; level: number }) {
  const { data, loading, error } = useApi(() => getAbilities());
  const abilities: AbilityView[] = data?.abilities ?? [];

  return (
    <div className="panel">
      <h3>Приёмы боя</h3>
      <div className="muted" style={{ marginBottom: 6 }}>Класс: {classId} · Уровень: {level}</div>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <thead>
            <tr><th className="muted">Название</th><th className="muted">Тип</th><th className="muted">Мана</th><th className="muted">Описание</th></tr>
          </thead>
          <tbody>
            {abilities.map((a) => (
              <tr key={a.id}>
                <td className="val accent">{a.name}</td>
                <td className="muted">{a.kind}</td>
                <td className="val">{a.manaCost}</td>
                <td>{a.description}</td>
              </tr>
            ))}
            {abilities.length === 0 && <tr><td className="muted">Нет доступных приёмов.</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}
