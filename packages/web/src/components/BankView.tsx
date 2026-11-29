"use client";
import { useState } from "react";
import type { Character, ClientMessage } from "@carnage/shared";
import { bankDeposit, bankWithdraw, bankTransfer, getBank, type BankResponse } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function BankView({
  character,
  send,
}: {
  character: Character;
  send: (m: ClientMessage) => void;
}) {
  const { data, loading, error, reload } = useApi(() => getBank());
  const bank: BankResponse | null = data;
  const goldOnHand = bank?.gold ?? character.gold;
  const bankBal = bank?.bank ?? 0;

  const [mode, setMode] = useState<"deposit" | "withdraw" | "transfer">("deposit");
  const [amount, setAmount] = useState("");
  const [target, setTarget] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return;
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "deposit") await bankDeposit(n);
      else if (mode === "withdraw") await bankWithdraw(n);
      else {
        if (!target) { setNotice("Укажите получателя."); setBusy(false); return; }
        await bankTransfer(target, n);
      }
      setNotice("Операция выполнена.");
      setAmount("");
      setTarget("");
      reload();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h3>Банк</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      <table className="stat-table">
        <tbody>
          <tr>
            <td className="label">Золото на руках</td>
            <td className="val accent">{goldOnHand}</td>
          </tr>
          <tr>
            <td className="label">Вклад в банке</td>
            <td className="val">{bankBal}</td>
          </tr>
        </tbody>
      </table>

      <h3 style={{ marginTop: 10 }}>Операция</h3>
      <div className="row" style={{ marginBottom: 6 }}>
        <button className={mode === "deposit" ? "active" : ""} onClick={() => setMode("deposit")}>Вложить</button>
        <button className={mode === "withdraw" ? "active" : ""} onClick={() => setMode("withdraw")}>Снять</button>
        <button className={mode === "transfer" ? "active" : ""} onClick={() => setMode("transfer")}>Перевод</button>
      </div>
      <form onSubmit={submit} className="col">
        {mode === "transfer" && (
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Имя получателя"
          />
        )}
        <div className="row">
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Сумма"
            style={{ flex: 1 }}
          />
          <button type="submit" disabled={busy}>
            {mode === "deposit" ? "Вложить" : mode === "withdraw" ? "Снять" : "Перевести"}
          </button>
        </div>
      </form>
      {notice && <div className="muted" style={{ marginTop: 6 }}>{notice}</div>}

      <div className="muted" style={{ marginTop: 8, fontSize: 11 }}>
        Перевод в чате: <button onClick={() => send({ t: "chat", text: "[bank]" })}>сообщить</button>
      </div>
    </div>
  );
}
