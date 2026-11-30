"use client";

export type TabId =
  | "location"
  | "inventory"
  | "shop"
  | "craft"
  | "zayavka"
  | "questbook"
  | "rankings"
  | "mail"
  | "market"
  | "clan"
  | "pets"
  | "bank"
  | "stats"
  | "exp-table"
  | "locator"
  | "map"
  | "settings";

const TABS: { id: TabId; label: string }[] = [
  { id: "location", label: "Локация" },
  { id: "inventory", label: "Инвентарь" },
  { id: "shop", label: "Магазин" },
  { id: "craft", label: "Крафт" },
  { id: "zayavka", label: "Поединки" },
  { id: "questbook", label: "Задания" },
  { id: "rankings", label: "Топ" },
  { id: "mail", label: "Почта" },
  { id: "market", label: "Рынок" },
  { id: "clan", label: "Клан" },
  { id: "pets", label: "Питомцы" },
  { id: "bank", label: "Банк" },
  { id: "stats", label: "Навыки" },
  { id: "exp-table", label: "Опыт" },
  { id: "locator", label: "Локатор" },
  { id: "map", label: "Карта" },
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
