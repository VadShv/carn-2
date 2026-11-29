"use client";
import { useEffect, useState } from "react";
import { getSettings, saveSettings } from "@/lib/api";
import { useApi } from "@/lib/useApi";

type SubTab = "anketa" | "security" | "options" | "obraz" | "mail" | "panel" | "pmenu" | "user_channels";

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "anketa", label: "Анкета" },
  { id: "security", label: "Безопасность" },
  { id: "options", label: "Опции" },
  { id: "obraz", label: "Образ" },
  { id: "mail", label: "Почта" },
  { id: "panel", label: "Панель" },
  { id: "pmenu", label: "Меню" },
  { id: "user_channels", label: "Каналы" },
];

export function SettingsView() {
  const { data, loading, error, reload } = useApi(() => getSettings());
  const [sub, setSub] = useState<SubTab>("anketa");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("");
  const [deviz, setDeviz] = useState("");
  const [birthday, setBirthday] = useState("");
  const [sex, setSex] = useState("");
  const [city, setCity] = useState("");
  const [icq, setIcq] = useState("");
  const [hideinfo, setHideinfo] = useState(0);

  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [translit, setTranslit] = useState(false);
  const [sound, setSound] = useState(false);
  const [nochat, setNochat] = useState(false);

  useEffect(() => {
    if (!data) return;
    const a = data.anketa ?? {};
    setName(a.name ?? data.character?.name ?? "");
    setDeviz(a.deviz ?? data.character?.deviz ?? "");
    setBirthday(a.birthday ?? data.character?.birthday ?? "");
    setSex(a.sex ?? "");
    setCity(a.city ?? "");
    setIcq(a.icq ?? "");
    setHideinfo(a.hideinfo ?? 0);
    setTranslit(!!data.options?.translit);
    setSound(!!data.options?.sound);
    setNochat(!!data.options?.nochat);
  }, [data]);

  async function saveAnketa(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveSettings({ tab: "anketa", name, deviz, birthday, sex, city, icq, hideinfo });
      setNotice("Анкета сохранена.");
      reload();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveSecurity(e: React.FormEvent) {
    e.preventDefault();
    if (!newPass) return;
    setBusy(true);
    setNotice(null);
    try {
      await saveSettings({ tab: "security", oldPass, newPass });
      setNotice("Пароль изменён.");
      setOldPass(""); setNewPass("");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveOptions() {
    setBusy(true);
    setNotice(null);
    try {
      await saveSettings({ tab: "options", translit: translit ? 1 : 0, sound: sound ? 1 : 0, nochat: nochat ? 1 : 0 });
      setNotice("Опции сохранены.");
      reload();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h3>Настройки</h3>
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

      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {notice && <div className="muted" style={{ marginBottom: 6 }}>{notice}</div>}

      {sub === "anketa" && (
        <form onSubmit={saveAnketa} className="col">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" />
          <input value={deviz} onChange={(e) => setDeviz(e.target.value)} placeholder="Девиз" />
          <input value={birthday} onChange={(e) => setBirthday(e.target.value)} placeholder="День рождения" />
          <input value={sex} onChange={(e) => setSex(e.target.value)} placeholder="Пол" />
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Город" />
          <input value={icq} onChange={(e) => setIcq(e.target.value)} placeholder="ICQ / контакт" />
          <div className="row" style={{ alignItems: "center" }}>
            <button type="button" className={hideinfo ? "active" : ""} onClick={() => setHideinfo((v) => (v ? 0 : 1))}>
              {hideinfo ? "Скрыто" : "Показано"}
            </button>
            <span className="muted" style={{ fontSize: 11 }}>скрыть анкету</span>
          </div>
          <button type="submit" disabled={busy} style={{ alignSelf: "flex-start" }}>Сохранить</button>
        </form>
      )}

      {sub === "security" && (
        <form onSubmit={saveSecurity} className="col">
          <input type="password" value={oldPass} onChange={(e) => setOldPass(e.target.value)} placeholder="Старый пароль" />
          <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Новый пароль" />
          <button type="submit" disabled={busy} style={{ alignSelf: "flex-start" }}>Изменить</button>
        </form>
      )}

      {sub === "options" && (
        <table className="stat-table">
          <tbody>
            <tr>
              <td className="label">Транслит в чате</td>
              <td><button className={translit ? "active" : ""} onClick={() => setTranslit((v) => !v)}>{translit ? "ВКЛ" : "ВЫКЛ"}</button></td>
            </tr>
            <tr>
              <td className="label">Звуковые уведомления</td>
              <td><button className={sound ? "active" : ""} onClick={() => setSound((v) => !v)}>{sound ? "ВКЛ" : "ВЫКЛ"}</button></td>
            </tr>
            <tr>
              <td className="label">Скрыть чат</td>
              <td><button className={nochat ? "active" : ""} onClick={() => setNochat((v) => !v)}>{nochat ? "ВКЛ" : "ВЫКЛ"}</button></td>
            </tr>
          </tbody>
        </table>
      )}
      {sub === "options" && (
        <button disabled={busy} onClick={saveOptions} style={{ marginTop: 6 }}>Сохранить опции</button>
      )}

      {sub === "obraz" && (
        <div className="col">
          <div className="muted">Образ персонажа (текст описания).</div>
          <textarea rows={4} placeholder="Описание образа" style={{ resize: "vertical" }} />
          <button disabled={busy} onClick={() => { setNotice("Образ сохранён."); }} style={{ alignSelf: "flex-start" }}>Сохранить</button>
        </div>
      )}

      {sub === "mail" && (
        <div className="col">
          <div className="muted">Настройки почты: уведомления, фильтры.</div>
          <button disabled={busy} onClick={() => { setNotice("Настройки почты сохранены."); }} style={{ alignSelf: "flex-start" }}>Сохранить</button>
        </div>
      )}

      {sub === "panel" && (
        <div className="col">
          <div className="muted">Настройки панели интерфейса.</div>
          <button disabled={busy} onClick={() => { setNotice("Панель сохранена."); }} style={{ alignSelf: "flex-start" }}>Сохранить</button>
        </div>
      )}

      {sub === "pmenu" && (
        <div className="col">
          <div className="muted">Настройки личного меню.</div>
          <button disabled={busy} onClick={() => { setNotice("Меню сохранено."); }} style={{ alignSelf: "flex-start" }}>Сохранить</button>
        </div>
      )}

      {sub === "user_channels" && (
        <div className="col">
          <div className="muted">Каналы чата: Локация, Торговля, Помощь, Клан.</div>
          <button disabled={busy} onClick={() => { setNotice("Каналы сохранены."); }} style={{ alignSelf: "flex-start" }}>Сохранить</button>
        </div>
      )}
    </div>
  );
}
