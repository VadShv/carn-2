"use client";
import { useState } from "react";
import { ITEM_DEFS } from "@carnage/shared";
import type { Character, InventoryItem } from "@carnage/shared";
import {
  acceptQuest,
  completeQuest,
  getQuests,
  type Quest,
  type QuestCategory,
} from "@/lib/api";
import { useApi } from "@/lib/useApi";

const STATUS_LABEL: Record<Quest["status"], string> = {
  available: "Не выполнен",
  active: "В работе",
  done: "Выполнено",
};

const DEFAULT_CATEGORIES: { id: QuestCategory; label: string }[] = [
  { id: "current", label: "Текущие" },
  { id: "repeatable", label: "Повторяемые" },
  { id: "archive", label: "Архивные" },
];

export function QuestbookView({
  character,
  inventory,
}: {
  character: Character;
  inventory: InventoryItem[];
}) {
  const { data, loading, error, reload } = useApi(() => getQuests());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cat, setCat] = useState<QuestCategory>("current");

  const quests: Quest[] = data?.quests ?? [];
  const categories = data?.categories ?? DEFAULT_CATEGORIES;
  const daily = data?.dailyQuestCount ?? { done: 0, total: 40 };
  const visible = quests.filter((q) => q.category === cat);

  const totalMass = inventory.reduce(
    (sum, it) => sum + it.qty * (ITEM_DEFS[it.defId]?.mass ?? 1),
    0,
  );
  const massCap = 24;
  const florins = character.gold;
  const sistersii = 0;
  const finOps = 50;

  async function act(q: Quest, kind: "accept" | "complete") {
    setBusyId(q.id);
    setNotice(null);
    try {
      const res = kind === "accept" ? await acceptQuest(q.id) : await completeQuest(q.id);
      setNotice(
        kind === "accept"
          ? `Задание «${q.title}» принято.`
          : `Задание «${q.title}» завершено.`,
      );
      void res;
      reload();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="panel">
      <h3>Задания</h3>

      <div className="row" style={{ alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
        {categories.map((c) => (
          <button
            key={c.id}
            className={cat === c.id ? "active" : ""}
            style={{
              padding: "2px 8px",
              fontSize: 11,
              borderColor: cat === c.id ? "var(--accent)" : undefined,
            }}
            onClick={() => setCat(c.id)}
          >
            {c.label}
          </button>
        ))}
        <span className="muted" style={{ marginLeft: "auto", fontSize: 11 }}>
          Ежедневных квестов {daily.done}/{daily.total}
        </span>
      </div>

      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {notice && <div className="muted" style={{ marginBottom: 6 }}>{notice}</div>}

      {!loading && !error && (
        <table className="stat-table">
          <thead>
            <tr>
              <th className="label" style={{ width: "40%" }}>Название квеста</th>
              <th style={{ width: "18%" }}>Персонаж</th>
              <th style={{ width: "12%" }}>Город</th>
              <th style={{ width: "12%" }}>Время на выполнение</th>
              <th style={{ width: "18%" }}>Статус</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((q) => (
              <tr key={q.id}>
                <td className="val">
                  <b>{q.title}</b>
                </td>
                <td className="val">
                  {q.npcName} [{q.npcLevel}]
                </td>
                <td className="val">{q.city}</td>
                <td className="val">{q.timeLimit}</td>
                <td className="val">
                  <span
                    className={
                      q.status === "done" ? "good" : q.status === "active" ? "accent" : "muted"
                    }
                    style={{ fontSize: 11 }}
                  >
                    {STATUS_LABEL[q.status]}
                  </span>
                  <div className="row" style={{ marginTop: 3, gap: 4 }}>
                    {q.status === "available" && (
                      <button
                        disabled={busyId === q.id}
                        style={{ padding: "1px 6px", fontSize: 10 }}
                        onClick={() => act(q, "accept")}
                      >
                        принять
                      </button>
                    )}
                    {q.status === "active" && (
                      <button
                        disabled={busyId === q.id}
                        style={{ padding: "1px 6px", fontSize: 10 }}
                        onClick={() => act(q, "complete")}
                      >
                        выполнить
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  Заданий в этой категории нет.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      <div style={{ marginTop: 8, fontSize: 11 }} className="muted">
        Масса всех вещей: {totalMass}/{massCap}
        <br />
        Флорины: {florins.toFixed(2)}
        <br />
        Сестерции: {sistersii.toFixed(2)}
        <br />
        Финансовые операции: {finOps}
      </div>
    </div>
  );
}
