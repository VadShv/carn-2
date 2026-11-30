"use client";

export type TabId =
  | "location"
  | "inventory"
  | "zayavka"
  | "questbook"
  | "bank"
  | "stats"
  | "settings"
  | "info"
  | "char"
  | "locator"
  | "exp-table"
  | "exp-table-animals"
  | "shop"
  | "craft"
  | "rankings"
  | "mail"
  | "market"
  | "clan"
  | "pets"
  | "map";

const MAIN_TABS: { id: TabId; label: string }[] = [
  { id: "location", label: "Локация" },
  { id: "inventory", label: "Инвентарь" },
  { id: "zayavka", label: "Поединки" },
  { id: "questbook", label: "Задания" },
  { id: "bank", label: "Банк" },
  { id: "stats", label: "Навыки" },
  { id: "settings", label: "Настройки" },
];

const SECONDARY_LINKS: { id: TabId; label: string }[] = [
  { id: "locator", label: "Локатор" },
  { id: "exp-table", label: "Таблица опыта" },
  { id: "exp-table-animals", label: "Таблица опыта животных" },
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
      <div className="topbar-row topbar-header">
        <span className="brand">КАРНАЖ</span>
        <span className="tab" onClick={() => onSelect("location")}>Верхнее меню</span>
        <span
          className={`tab ${active === "info" ? "active" : ""}`}
          onClick={() => onSelect("info")}
        >
          Информация
        </span>
        <span
          className={`tab ${active === "char" ? "active" : ""}`}
          onClick={() => onSelect("char")}
        >
          Персонаж
        </span>
        <span className="tab" onClick={() => window.location.reload()}>
          Обновить
        </span>
        <span className="tab" onClick={onLogout} style={{ color: "var(--bad)" }}>
          Выход
        </span>
        <span className="spacer" />
        <span className={`conn ${connected ? "good" : "bad"}`}>
          {connected ? "● в сети" : "○ нет связи"}
        </span>
      </div>

      <div className="topbar-row topbar-secondary">
        {SECONDARY_LINKS.map((t) => (
          <span
            key={t.id}
            className={`tab ${active === t.id ? "active" : ""}`}
            onClick={() => onSelect(t.id)}
          >
            {t.label}
          </span>
        ))}
      </div>

      <div className="topbar-row topbar-main">
        {MAIN_TABS.map((t) => (
          <span
            key={t.id}
            className={`tab ${active === t.id ? "active" : ""}`}
            onClick={() => onSelect(t.id)}
          >
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}
