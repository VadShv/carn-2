"use client";
import { CLASS_LABEL } from "@carnage/shared";
import { getPlayer, type PlayerProfile } from "@/lib/api";
import { useApi } from "@/lib/useApi";

const ALIGN_LABEL: Record<string, string> = {
  light: "Свет",
  dark: "Тьма",
  neutral: "Нейтрал",
};

export function ProfileView({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, loading, error } = useApi(() => getPlayer(id), [id]);
  const p: PlayerProfile | null = data;

  return (
    <div
      className="modal-overlay"
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: 20,
      }}
      onClick={onClose}
    >
      <div
        className="panel"
        style={{ maxWidth: 420, width: "90%", maxHeight: "85vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row" style={{ alignItems: "center" }}>
          <h3 style={{ margin: 0, border: "none", paddingBottom: 0, flex: 1 }}>
            Профиль игрока
          </h3>
          <button onClick={onClose}>×</button>
        </div>
        {loading && <div className="muted" style={{ marginTop: 6 }}>Загрузка…</div>}
        {error && <div className="bad" style={{ marginTop: 6 }}>Ошибка: {error}</div>}
        {p && (
          <>
            <table className="stat-table" style={{ marginTop: 6 }}>
              <tbody>
                <tr><td className="label">Имя</td><td className="val accent">{p.name} [{p.level}]</td></tr>
                <tr><td className="label">Класс</td><td className="val">{CLASS_LABEL[p.class as keyof typeof CLASS_LABEL] ?? p.class}</td></tr>
                <tr><td className="label">Склонность</td><td className="val">{ALIGN_LABEL[p.align] ?? p.align}</td></tr>
                <tr><td className="label">HP</td><td className="val">{p.hpNow}/{p.hpAll}</td></tr>
                <tr><td className="label">Золото</td><td className="val accent">{p.gold}</td></tr>
                <tr><td className="label">Опыт</td><td className="val">{p.exp}</td></tr>
                {p.deviz && <tr><td className="label">Девиз</td><td className="val">{p.deviz}</td></tr>}
                {p.locationId && <tr><td className="label">Локация</td><td className="val">{p.locationId}</td></tr>}
              </tbody>
            </table>
            {p.base && (
              <>
                <h3 style={{ marginTop: 8 }}>Характеристики</h3>
                <table className="stat-table">
                  <tbody>
                    <tr><td className="label">Сила</td><td className="val">{p.base.sila}</td></tr>
                    <tr><td className="label">Ловкость</td><td className="val">{p.base.lovkost}</td></tr>
                    <tr><td className="label">Интуиция</td><td className="val">{p.base.intua}</td></tr>
                    <tr><td className="label">Выносл.</td><td className="val">{p.base.vinosl}</td></tr>
                  </tbody>
                </table>
              </>
            )}
            {p.equipment && p.equipment.length > 0 && (
              <>
                <h3 style={{ marginTop: 8 }}>Снаряжение</h3>
                <table className="stat-table">
                  <tbody>
                    {p.equipment.map((eq, i) => (
                      <tr key={i}>
                        <td className="label">{eq.slot}</td>
                        <td className="val">{eq.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
