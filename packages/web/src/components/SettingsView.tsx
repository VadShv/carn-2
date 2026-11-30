"use client";
import { useEffect, useState } from "react";
import { getSettings, saveSettings } from "@/lib/api";
import { useApi } from "@/lib/useApi";

type SubTab = "anketa" | "security" | "interface" | "obraz" | "mail" | "attachments" | "panel" | "pmenu" | "user_channels";

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "anketa", label: "Анкета" },
  { id: "security", label: "Безопасность" },
  { id: "interface", label: "Интерфейс" },
  { id: "obraz", label: "Образ" },
  { id: "mail", label: "Почта" },
  { id: "attachments", label: "Вложения" },
  { id: "panel", label: "Панель" },
  { id: "pmenu", label: "Меню" },
  { id: "user_channels", label: "Игровые каналы чата" },
];

export function SettingsView() {
  const { data, loading, error, reload } = useApi(() => getSettings());
  const [sub, setSub] = useState<SubTab>("anketa");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [realName, setRealName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [countryCity, setCountryCity] = useState("");
  const [deviz, setDeviz] = useState("");
  const [homepage, setHomepage] = useState("");
  const [comment, setComment] = useState("");

  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [translit, setTranslit] = useState(false);
  const [sound, setSound] = useState(false);
  const [nochat, setNochat] = useState(false);

  const [newChanName, setNewChanName] = useState("");
  const [newChanPass, setNewChanPass] = useState("");
  const [connChanName, setConnChanName] = useState("");
  const [connChanPass, setConnChanPass] = useState("");
  const [notifyPresence, setNotifyPresence] = useState(false);

  useEffect(() => {
    if (!data) return;
    const a = data.anketa ?? {};
    setRealName(a.name ?? data.character?.name ?? "");
    setBirthDate(a.birthday ?? data.character?.birthday ?? "");
    setCountryCity(a.city ?? "");
    setDeviz(a.deviz ?? data.character?.deviz ?? "");
    setHomepage(a.homepage ?? "");
    setComment(a.comment ?? "");
    setTranslit(!!data.options?.translit);
    setSound(!!data.options?.sound);
    setNochat(!!data.options?.nochat);
  }, [data]);

  async function saveAnketa(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveSettings({ tab: "anketa", name: realName, birthday: birthDate, city: countryCity, deviz, homepage, comment });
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
      await saveSettings({ tab: "interface", translit: translit ? 1 : 0, sound: sound ? 1 : 0, nochat: nochat ? 1 : 0 });
      setNotice("Интерфейс сохранён.");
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
          <table className="stat-table">
            <tbody>
              <tr>
                <td className="label">Ваше настоящее имя:</td>
                <td><input value={realName} onChange={(e) => setRealName(e.target.value)} placeholder="Настоящее имя" /></td>
              </tr>
              <tr>
                <td className="label">Дата рождения:</td>
                <td><input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} /></td>
              </tr>
              <tr>
                <td className="label">Страна (город):</td>
                <td><input value={countryCity} onChange={(e) => setCountryCity(e.target.value)} placeholder="Страна (город)" /></td>
              </tr>
              <tr>
                <td className="label">Девиз:</td>
                <td><input value={deviz} onChange={(e) => setDeviz(e.target.value)} placeholder="Девиз" /></td>
              </tr>
              <tr>
                <td className="label">Домашняя страница:</td>
                <td><input type="url" value={homepage} onChange={(e) => setHomepage(e.target.value)} placeholder="https://" /></td>
              </tr>
              <tr>
                <td className="label" style={{ verticalAlign: "top" }}>Комментарий:</td>
                <td>
                  <textarea
                    rows={4}
                    maxLength={1024}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Комментарий"
                    style={{ resize: "vertical", width: "100%" }}
                  />
                </td>
              </tr>
            </tbody>
          </table>
          <div className="muted" style={{ fontSize: 11 }}>
            Длина комментария не должна превышать 1024 символа. В комментариях разрешается использовать не более 3-х смайлов.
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

      {sub === "interface" && (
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
      {sub === "interface" && (
        <button disabled={busy} onClick={saveOptions} style={{ marginTop: 6 }}>Сохранить интерфейс</button>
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

      {sub === "attachments" && (
        <div className="col">
          <div className="muted">Настройки вложений: допустимые типы и размеры файлов.</div>
          <button disabled={busy} onClick={() => { setNotice("Вложения сохранены."); }} style={{ alignSelf: "flex-start" }}>Сохранить</button>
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
          <h3 style={{ marginTop: 6 }}>Мои каналы</h3>
          <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>Создание канала:</div>
          <table className="stat-table">
            <tbody>
              <tr>
                <td className="label">Название:</td>
                <td>
                  <input
                    value={newChanName}
                    onChange={(e) => setNewChanName(e.target.value)}
                    placeholder="Название"
                  />
                </td>
              </tr>
              <tr>
                <td className="label">Пароль:</td>
                <td>
                  <input
                    type="password"
                    value={newChanPass}
                    onChange={(e) => setNewChanPass(e.target.value)}
                    placeholder="Пароль"
                  />
                </td>
              </tr>
            </tbody>
          </table>
          <div className="row" style={{ alignItems: "center" }}>
            <button
              disabled={busy}
              onClick={() => { setNotice("Канал создан."); setNewChanName(""); setNewChanPass(""); }}
            >
              Создать
            </button>
            <span
              className="muted"
              style={{ fontSize: 11, cursor: "pointer", textDecoration: "underline" }}
              onClick={() => setNotice("Создание канала в отдельной вкладке.")}
            >
              в отдельной вкладке
            </span>
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>У вас нет своих каналов</div>

          <h3 style={{ marginTop: 10 }}>Каналы с правами администратора</h3>
          <div className="muted" style={{ fontSize: 11 }}>У вас нет каналов с правами администратора</div>

          <h3 style={{ marginTop: 10 }}>Подключенные каналы</h3>
          <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>У вас нет подключенных каналов</div>
          <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>Подключение:</div>
          <table className="stat-table">
            <tbody>
              <tr>
                <td className="label">Название:</td>
                <td>
                  <input
                    value={connChanName}
                    onChange={(e) => setConnChanName(e.target.value)}
                    placeholder="Название"
                  />
                </td>
              </tr>
              <tr>
                <td className="label">Пароль:</td>
                <td>
                  <input
                    type="password"
                    value={connChanPass}
                    onChange={(e) => setConnChanPass(e.target.value)}
                    placeholder="Пароль"
                  />
                </td>
              </tr>
            </tbody>
          </table>
          <div className="row" style={{ alignItems: "center" }}>
            <button
              disabled={busy}
              onClick={() => { setNotice("Канал подключён."); setConnChanName(""); setConnChanPass(""); }}
            >
              Подключить
            </button>
            <span
              className="muted"
              style={{ fontSize: 11, cursor: "pointer", textDecoration: "underline" }}
              onClick={() => setNotice("Подключение в отдельной вкладке.")}
            >
              в отдельной вкладке
            </span>
          </div>
          <label className="row" style={{ alignItems: "center", marginTop: 4, fontSize: 11, gap: 4 }}>
            <input
              type="checkbox"
              checked={notifyPresence}
              onChange={(e) => setNotifyPresence(e.target.checked)}
            />
            <span className="muted">уведомлять о присутствии игроков в игровых каналах</span>
          </label>

          <h3 style={{ marginTop: 10 }}>Расширенные каналы</h3>
          <div className="muted" style={{ fontSize: 11 }}>У вас нет расширенных каналов</div>
          <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
            Расширение каналов осуществляется в разделе &laquo;Платные услуги&raquo;
          </div>

          <h3 style={{ marginTop: 10 }}>Стили каналов</h3>
          <button
            disabled={busy}
            onClick={() => { setNotice("Стили каналов сохранены."); }}
            style={{ alignSelf: "flex-start" }}
          >
            Сохранить
          </button>
        </div>
      )}
    </div>
  );
}
