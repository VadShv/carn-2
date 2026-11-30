"use client";
import { useState } from "react";
import type { Character, ClientMessage, PlayerView } from "@carnage/shared";
import { createZayavka, getZayavka, joinZayavka, type ZayavkaApp } from "@/lib/api";
import { useApi } from "@/lib/useApi";

const TYPE_LABEL: Record<string, string> = {
  duel: "Дуэль",
  group: "Группа",
  chaos: "Хаос",
  training: "Тренировка",
};

export function ZayavkaView({
  character,
  online,
  send,
}: {
  character: Character;
  online: PlayerView[];
  send: (m: ClientMessage) => void;
}) {
  const { data, loading, error, reload } = useApi(() => getZayavka());
  const apps: ZayavkaApp[] = data?.applications ?? [];
  const [type, setType] = useState("duel");
  const [timeout, setTimeout] = useState("1");
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await createZayavka({ type, comment });
      setNotice("Заявка создана.");
      setComment("");
      reload();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function join(id: string) {
    setBusy(true);
    setNotice(null);
    try {
      await joinZayavka(id);
      setNotice("Вы присоединились к заявке.");
      reload();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h3>Заявки на бой</h3>
      <div className="muted" style={{ marginBottom: 4 }}>
        {character.name} [{character.level}]
      </div>
      <div className="muted" style={{ marginBottom: 8 }}>
        Бои: {apps.length}
      </div>

      <h3 style={{ marginTop: 10 }}>Подать заявку на бой</h3>
      <form onSubmit={create} className="col">
        <div className="row">
          {["duel", "group", "chaos"].map((t) => (
            <button key={t} type="button" className={type === t ? "active" : ""} onClick={() => setType(t)}>
              {TYPE_LABEL[t] ?? t}
            </button>
          ))}
        </div>
        <div className="row" style={{ alignItems: "center" }}>
          <span className="muted">Таймаут:</span>
          {["1", "3", "5"].map((t) => (
            <button key={t} type="button" className={timeout === t ? "active" : ""} onClick={() => setTimeout(t)}>
              {t === "1" ? "1 минута" : `${t} минуты`}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => send({ t: "botFight" })}>Бой с тренером</button>
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Комментарий" />
        <button type="submit" disabled={busy} style={{ alignSelf: "flex-start" }}>Создать</button>
      </form>

      <h3 style={{ marginTop: 10 }}>Заявки ({apps.length})</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <tbody>
            {apps.map((a) => (
              <tr key={a.id}>
                <td className="val">
                  <b>{a.by}</b> [{a.level}]
                  <span className="muted"> · {TYPE_LABEL[a.type] ?? a.type}</span>
                  {a.teamSize ? <span className="muted"> · {a.teamSize}×{a.teamSize}</span> : null}
                  {a.comment && <div className="muted" style={{ fontSize: 11 }}>{a.comment}</div>}
                </td>
                <td style={{ width: 70 }}>
                  {a.by !== character.name && (
                    <button disabled={busy} onClick={() => join(a.id)}>присоед.</button>
                  )}
                </td>
              </tr>
            ))}
            {apps.length === 0 && (
              <tr><td className="muted">нет заявок</td></tr>
            )}
          </tbody>
        </table>
      )}

      <h3 style={{ marginTop: 10 }}>Доступные противники</h3>
      <table className="stat-table">
        <tbody>
          {online
            .filter((p) => p.id !== character.id)
            .map((p) => (
              <tr key={p.id}>
                <td className="val">{p.name} [{p.level}]</td>
                <td style={{ width: 70 }}>
                  <button onClick={() => send({ t: "challenge", targetId: p.id })}>вызов</button>
                </td>
              </tr>
            ))}
          {online.length <= 1 && (
            <tr><td className="muted">никого нет</td></tr>
          )}
        </tbody>
      </table>
      {notice && <div className="muted" style={{ marginTop: 6 }}>{notice}</div>}
    </div>
  );
}
