"use client";

export type TabId =
  | "location"
  | "inventory"
  | "zayavka"
  | "questbook"
  | "bank"
  | "stats"
  | "settings";

const TABS: { id: TabId; label: string }[] = [
  { id: "location", label: "Локация" },
  { id: "inventory", label: "Инвентарь" },
  { id: "zayavka", label: "Поединки" },
  { id: "questbook", label: "Задания" },
  { id: "bank", label: "Банк" },
  { id: "stats", label: "Навыки" },
  { id: "settings", label: "Настройки" },
];

export function TopMenu({
  active,
  onSelect,
  connected,
  onLogout,
}: {
  active: TabId;
  onSelect: (t: TabId) => void;
  connected: boolean;
  onLogout: () => void;
}) {
  return (
    <div className="topbar area-topbar">
      <span className="brand">КАРНАЖ</span>
      {TABS.map((t) => (
        <span
          key={t.id}
          className={`tab ${active === t.id ? "active" : ""}`}
          onClick={() => onSelect(t.id)}
        >
          {t.label}
        </span>
      ))}
      <span className="spacer" />
      <span className={`conn ${connected ? "good" : "bad"}`}>
        {connected ? "● в сети" : "○ нет связи"}
      </span>
      <span className="tab" onClick={onLogout} style={{ color: "var(--bad)" }}>
        Выход
      </span>
    </div>
  );
}
