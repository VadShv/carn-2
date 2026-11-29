"use client";
import { useState } from "react";

export function SettingsView() {
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [translit, setTranslit] = useState(false);
  const [sound, setSound] = useState(false);

  function changePass(e: React.FormEvent) {
    e.preventDefault();
    if (!newPass) return;
    setNotice("Пароль изменён (демо).");
    setOldPass("");
    setNewPass("");
  }

  return (
    <div className="panel">
      <h3>Настройки</h3>

      <h3 style={{ marginTop: 8 }}>Сменить пароль</h3>
      <form onSubmit={changePass} className="col">
        <input
          type="password"
          value={oldPass}
          onChange={(e) => setOldPass(e.target.value)}
          placeholder="Старый пароль"
        />
        <input
          type="password"
          value={newPass}
          onChange={(e) => setNewPass(e.target.value)}
          placeholder="Новый пароль"
        />
        <button type="submit">Изменить</button>
      </form>
      {notice && <div className="muted" style={{ marginTop: 4 }}>{notice}</div>}

      <h3 style={{ marginTop: 10 }}>Интерфейс</h3>
      <table className="stat-table">
        <tbody>
          <tr>
            <td className="label">Транслит в чате</td>
            <td>
              <button
                onClick={() => setTranslit((v) => !v)}
                className={translit ? "active" : ""}
              >
                {translit ? "ВКЛ" : "ВЫКЛ"}
              </button>
            </td>
          </tr>
          <tr>
            <td className="label">Звуковые уведомления</td>
            <td>
              <button
                onClick={() => setSound((v) => !v)}
                className={sound ? "active" : ""}
              >
                {sound ? "ВКЛ" : "ВЫКЛ"}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
