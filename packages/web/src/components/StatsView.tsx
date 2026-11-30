"use client";
import { useState } from "react";
import type { Character, InventoryItem } from "@carnage/shared";
import { CharacterSheet } from "./CharacterSheet";
import { AbilitiesView } from "./AbilitiesView";
import { BuffsTable } from "./BuffsTable";

type StatsSub = "navyki" | "sposob" | "rep" | "umenia" | "dostizh" | "collect" | "buffy";

const SUB_TABS: { id: StatsSub; label: string }[] = [
  { id: "navyki", label: "Навыки" },
  { id: "sposob", label: "Способности" },
  { id: "rep", label: "Репутация" },
  { id: "umenia", label: "Умения" },
  { id: "dostizh", label: "Достижения" },
  { id: "collect", label: "Коллекции" },
  { id: "buffy", label: "Бафы" },
];

export function StatsView({
  character,
  inventory,
}: {
  character: Character;
  inventory: InventoryItem[];
}) {
  const [sub, setSub] = useState<StatsSub>("navyki");

  return (
    <div className="col">
      <div className="panel">
        <div className="row wrap" style={{ marginBottom: 8 }}>
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              className={sub === t.id ? "active" : ""}
              style={{ padding: "2px 8px", fontSize: 11 }}
              onClick={() => setSub(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {sub === "navyki" && <CharacterSheet character={character} inventory={inventory} />}
      {sub === "sposob" && <AbilitiesView classId={character.class} level={character.level} />}
      {sub === "rep" && (
        <div className="panel">
          <h3>Репутация</h3>
          <div className="muted">Нет данных о репутации.</div>
        </div>
      )}
      {sub === "umenia" && (
        <div className="panel">
          <h3>Умения</h3>
          <div className="muted">Нет изученных умений.</div>
        </div>
      )}
      {sub === "dostizh" && (
        <div className="panel">
          <h3>Достижения</h3>
          <div className="muted">Нет достижений.</div>
        </div>
      )}
      {sub === "collect" && (
        <div className="panel">
          <h3>Коллекции</h3>
          <div className="muted">Нет коллекций.</div>
        </div>
      )}
      {sub === "buffy" && <BuffsTable />}
    </div>
  );
}
