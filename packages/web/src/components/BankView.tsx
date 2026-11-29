"use client";
import { useState } from "react";
import type { Character, ClientMessage } from "@carnage/shared";

export function BankView({
  character,
  send,
}: {
  character: Character;
  send: (m: ClientMessage) => void;
}) {
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [notice, setNotice] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return;
    setNotice(
      mode === "deposit"
        ? `Заявка на вклад ${n} золота отправлена.`
        : `Заявка на снятие ${n} золота отправлена.`,
    );
    send({ t: "chat", text: `[bank ${mode} ${n}]` });
    setAmount("");
  }

  return (
    <div className="panel">
      <h3>Банк</h3>
      <table className="stat-table">
        <tbody>
          <tr>
            <td className="label">Золото на руках</td>
            <td className="val accent">{character.gold}</td>
          </tr>
          <tr>
            <td className="label">Вклад в банке</td>
            <td className="val">0</td>
          </tr>
        </tbody>
      </table>

      <h3 style={{ marginTop: 10 }}>Операция</h3>
      <div className="row" style={{ marginBottom: 6 }}>
        <button
          className={mode === "deposit" ? "active" : ""}
          onClick={() => setMode("deposit")}
        >
          Вложить
        </button>
        <button
          className={mode === "withdraw" ? "active" : ""}
          onClick={() => setMode("withdraw")}
        >
          Снять
        </button>
      </div>
      <form onSubmit={submit} className="row">
        <input
          type="number"
          min={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Сумма"
          style={{ flex: 1 }}
        />
        <button type="submit">{mode === "deposit" ? "Вложить" : "Снять"}</button>
      </form>
      {notice && <div className="muted" style={{ marginTop: 6 }}>{notice}</div>}
    </div>
  );
}
