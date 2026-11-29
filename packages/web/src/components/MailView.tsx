"use client";
import { useState } from "react";
import { getMail, readMail, sendMail, type MailMsg } from "@/lib/api";
import { useApi } from "@/lib/useApi";

function fmtDate(at: number): string {
  const d = new Date(at);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function MailView() {
  const { data, loading, error, reload } = useApi(() => getMail());
  const messages: MailMsg[] = data?.messages ?? [];
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!to || !text) return;
    setBusy(true);
    setNotice(null);
    try {
      await sendMail({ to, subject, text });
      setNotice("Письмо отправлено.");
      setTo(""); setSubject(""); setText("");
      reload();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function open(m: MailMsg) {
    if (m.read) return;
    try { await readMail(m.id); reload(); } catch { /* ignore */ }
  }

  return (
    <div className="panel">
      <h3>Почта</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <tbody>
            {messages.map((m) => (
              <tr key={m.id} style={{ cursor: "pointer" }} onClick={() => open(m)}>
                <td style={{ width: 16 }}>{m.read ? "" : <span className="accent">●</span>}</td>
                <td className="val">{m.from}</td>
                <td className="val">{m.subject ?? "(без темы)"}</td>
                <td className="muted" style={{ width: 80 }}>{fmtDate(m.at)}</td>
              </tr>
            ))}
            {messages.length === 0 && (
              <tr><td className="muted">нет писем</td></tr>
            )}
          </tbody>
        </table>
      )}

      <h3 style={{ marginTop: 10 }}>Написать</h3>
      <form onSubmit={submit} className="col">
        <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Кому" />
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Тема" />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Текст"
          rows={3}
          style={{ resize: "vertical" }}
        />
        <button type="submit" disabled={busy} style={{ alignSelf: "flex-start" }}>Отправить</button>
      </form>
      {notice && <div className="muted" style={{ marginTop: 6 }}>{notice}</div>}
    </div>
  );
}
