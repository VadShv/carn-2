"use client";
import { useState } from "react";
import { LOCATIONS } from "@carnage/shared";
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

  const [accNum, setAccNum] = useState("");
  const [accPass, setAccPass] = useState("");

  const locName = bank?.location ?? LOCATIONS[character.locationId]?.name ?? character.locationId;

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
      <h3>Вход в банк</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}

      <div className="muted" style={{ marginBottom: 6 }}>Ваши счета</div>
      <table className="stat-table">
        <tbody>
          <tr>
            <td className="label">Номер счёта</td>
            <td className="val">#{character.id.slice(0, 8)}</td>
          </tr>
          <tr>
            <td className="label">Флорины на руках</td>
            <td className="val accent">{goldOnHand} фл.</td>
          </tr>
          <tr>
            <td className="label">Вклад в банке</td>
            <td className="val">{bankBal} фл.</td>
          </tr>
          <tr>
            <td className="label">Сестерции (premium)</td>
            <td className="val muted">0</td>
          </tr>
        </tbody>
      </table>

      <h3 style={{ marginTop: 10 }}>Получить доступ к счету</h3>
      <form
        className="col"
        onSubmit={(e) => { e.preventDefault(); setNotice("Доступ к счету получен."); }}
      >
        <table className="stat-table">
          <tbody>
            <tr>
              <td className="label">Номер счета:</td>
              <td>
                <input
                  value={accNum}
                  onChange={(e) => setAccNum(e.target.value)}
                  placeholder="Номер счета"
                />
              </td>
            </tr>
            <tr>
              <td className="label">Пароль:</td>
              <td>
                <input
                  type="password"
                  value={accPass}
                  onChange={(e) => setAccPass(e.target.value)}
                  placeholder="Пароль"
                />
              </td>
            </tr>
          </tbody>
        </table>
        <div className="row" style={{ alignItems: "center" }}>
          <span
            className="muted"
            style={{ fontSize: 11, cursor: "pointer", textDecoration: "underline" }}
            onClick={() => setNotice("Восстановление пароля.")}
          >
            Забыли пароль?
          </span>
          <button type="submit" disabled={busy}>Открыть счет</button>
        </div>
        <div className="muted" style={{ fontSize: 11 }}>по умолчанию вход без пароля</div>
      </form>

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
        *стоимость операции — 0 фл.
      </div>
      <div style={{ marginTop: 6, fontSize: 11, color: "var(--accent2)" }}>
        <b>Внимание! Акция!</b>
        <br />
        При следующей покупке сестерциев на сумму не менее 5 сестерциев — в подарок
        дополнительно 200% от суммы покупки! Акция действует один раз для этого
        персонажа. Бонусные сестерции придут на почту!
      </div>
      <div className="muted" style={{ marginTop: 6, fontSize: 11 }}>
        *В Банке можно открыть новый и закрыть существующий счет. Получив доступ к
        счету, вы сможете купить сестерции и обменять их на флорины.
      </div>
      <div className="muted" style={{ marginTop: 4, fontSize: 11 }}>
        *Внимание! Комиссия по всем операциям при работе с банковским счетом удаленно
        составляет 5%. Чтобы не платить комиссию, пройдите в здание банка.
      </div>
      <div style={{ marginTop: 8 }}>
        <div className="muted">{locName}</div>
        <div className="row" style={{ alignItems: "center", marginTop: 4 }}>
          <span className="muted">перейти:</span>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); setNotice("Переход в здание банка."); }}
            style={{ fontSize: 12 }}
          >
            {locName}
          </a>
        </div>
      </div>
    </div>
  );
}
