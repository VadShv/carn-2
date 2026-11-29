"use client";
import { useState } from "react";
import { acceptQuest, completeQuest, getQuests, type Quest } from "@/lib/api";
import { useApi } from "@/lib/useApi";

const STATUS_LABEL: Record<string, string> = {
  available: "Доступно",
  active: "В работе",
  done: "Выполнено",
};

export function QuestbookView() {
  const { data, loading, error, reload } = useApi(() => getQuests());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const quests: Quest[] = data?.quests ?? [];

  async function act(q: Quest, kind: "accept" | "complete") {
    setBusyId(q.id);
    setNotice(null);
    try {
      if (kind === "accept") await acceptQuest(q.id);
      else await completeQuest(q.id);
      setNotice(kind === "accept" ? `Задание «${q.title}» принято.` : `Задание «${q.title}» завершено.`);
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
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {notice && <div className="muted" style={{ marginBottom: 6 }}>{notice}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <tbody>
            {quests.map((q) => (
              <tr key={q.id}>
                <td className="val">
                  <b>{q.title}</b>
                  {q.desc && <div className="muted" style={{ fontSize: 11 }}>{q.desc}</div>}
                  {q.reward && <div className="accent" style={{ fontSize: 11 }}>Награда: {q.reward}</div>}
                  {q.progress && <div className="muted" style={{ fontSize: 11 }}>{q.progress}</div>}
                </td>
                <td style={{ width: 90 }}>
                  <span className="muted" style={{ fontSize: 11 }}>
                    {q.status ? STATUS_LABEL[q.status] ?? q.status : ""}
                  </span>
                  <div className="row" style={{ marginTop: 3 }}>
                    {q.status !== "active" && q.status !== "done" && (
                      <button disabled={busyId === q.id} onClick={() => act(q, "accept")}>принять</button>
                    )}
                    {q.status === "active" && (
                      <button disabled={busyId === q.id} onClick={() => act(q, "complete")}>сдать</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {quests.length === 0 && (
              <tr><td className="muted">Заданий пока нет. Исследуйте мир Карнажа!</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
