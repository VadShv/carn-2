"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { register, setToken } from "@/lib/api";

type Sex = "M" | "F";
type ClassId = "warrior" | "rogue" | "mage" | "healer";
type Align = "neutral" | "light" | "dark";

const CLASSES: { id: ClassId; name: string; icon: string; desc: string }[] = [
  { id: "warrior", name: "Воин", icon: "⚔️", desc: "Сила и выносливость. Мастер ближнего боя." },
  { id: "rogue", name: "Разбойник", icon: "🗡️", desc: "Ловкость и крит. Увертливый убийца." },
  { id: "mage", name: "Маг", icon: "🔮", desc: "Интуиция и мана. Повелитель стихий." },
  { id: "healer", name: "Жрец", icon: "✨", desc: "Мудрость и исцеление. Поддержка в бою." },
];

const ALIGNS: { id: Align; name: string; desc: string }[] = [
  { id: "neutral", name: "Нейтрал", desc: "Свободен от склонностей" },
  { id: "light", name: "Свет", desc: "Сражается за добро" },
  { id: "dark", name: "Тьма", desc: "Служит силам тьмы" },
];

const TOTAL_STEPS = 5;

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [sex, setSex] = useState<Sex | null>(null);
  const [cls, setCls] = useState<ClassId | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [align, setAlign] = useState<Align>("neutral");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function next() {
    setErr(null);
    if (step === 0 && !sex) return setErr("Выберите пол");
    if (step === 1 && !cls) return setErr("Выберите класс");
    if (step === 2 && !name.trim()) return setErr("Введите имя персонажа");
    if (step === 3 && (!email.trim() || !password)) return setErr("Заполните email и пароль");
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  }
  function back() {
    setErr(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function finish() {
    setErr(null);
    setBusy(true);
    try {
      const { token } = await register({
        email,
        password,
        name: name.trim(),
        sex: sex ?? "M",
        class: cls ?? "warrior",
        align,
      });
      setToken(token);
      router.push("/play");
    } catch (e) {
      setErr(String((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  const canNext =
    (step === 0 && !!sex) ||
    (step === 1 && !!cls) ||
    (step === 2 && !!name.trim()) ||
    (step === 3 && !!email.trim() && !!password) ||
    step === 4;

  return (
    <div className="wizard">
      <div className="logo" style={{ textAlign: "center", fontSize: 22, color: "var(--accent)", marginBottom: 8 }}>
        КАРНАЖ
      </div>
      <div className="progress">
        <span style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }} />
      </div>

      <div className="panel">
        {step === 0 && (
          <>
            <div className="step-title">Кто ты?</div>
            <div className="muted" style={{ marginBottom: 10, fontSize: 11, lineHeight: 1.6 }}>
              Откуда ты пришел? Из каких вселенных, каких миров твоя душа
              прилетела на свет мира Карнажа? Ты доблестный воин, сражающийся
              за свою судьбу, или слабая песчинка, которую уносит течением
              стремительная река реальности? Ты бренное тело или Вечная Душа?
              Бывают ли переживания во сне ярче тех, что ты испытываешь в
              жизни? Я раскрою тебе Секрет! Ты — властелин своего мира и своей
              реальности, каждая твоя мысль создает вселенную. Время пришло —
              поверь в свои безграничные силы и начни управлять своей судьбой
              прямо сейчас! Так скажи мне, кто ты?
            </div>
            <div className="choice-grid">
              {(["M", "F"] as Sex[]).map((s) => (
                <div
                  key={s}
                  className={`choice ${sex === s ? "selected" : ""}`}
                  onClick={() => setSex(s)}
                >
                  <div className="icon">{s === "M" ? "♂" : "♀"}</div>
                  <div className="name">{s === "M" ? "Мужчина" : "Женщина"}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="step-title">Выберите класс</div>
            <div className="choice-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
              {CLASSES.map((c) => (
                <div
                  key={c.id}
                  className={`choice ${cls === c.id ? "selected" : ""}`}
                  onClick={() => setCls(c.id)}
                >
                  <div className="icon">{c.icon}</div>
                  <div className="name">{c.name}</div>
                  <div className="desc">{c.desc}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="step-title">Имя персонажа</div>
            <div className="muted" style={{ marginBottom: 8, fontSize: 11 }}>
              Как будут звать вашего героя в мире Карнажа?
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="Имя"
              style={{ width: "100%" }}
            />
          </>
        )}

        {step === 3 && (
          <>
            <div className="step-title">Аккаунт</div>
            <div className="muted" style={{ marginBottom: 8, fontSize: 11 }}>
              Email и пароль для входа в игру
            </div>
            <div className="col">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                autoComplete="email"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Пароль"
                autoComplete="new-password"
              />
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="step-title">Склонность</div>
            <div className="muted" style={{ marginBottom: 8, fontSize: 11 }}>
              Выберите склонность персонажа
            </div>
            <div className="col">
              {ALIGNS.map((a) => (
                <div
                  key={a.id}
                  className={`choice ${align === a.id ? "selected" : ""}`}
                  onClick={() => setAlign(a.id)}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <div>
                    <div className="name">{a.name}</div>
                    <div className="desc">{a.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="muted" style={{ marginTop: 10, fontSize: 11 }}>
              Имя: <b className="accent">{name}</b> · Пол:{" "}
              <b className="accent">{sex === "M" ? "Мужчина" : "Женщина"}</b> · Класс:{" "}
              <b className="accent">{CLASSES.find((c) => c.id === cls)?.name}</b>
            </div>
          </>
        )}

        {err && <div className="bad" style={{ marginTop: 8 }}>{err}</div>}

        <div className="nav">
          {step > 0 ? (
            <button onClick={back}>← Назад</button>
          ) : (
            <span />
          )}
          {step < TOTAL_STEPS - 1 ? (
            <button onClick={next} disabled={!canNext}>
              Далее →
            </button>
          ) : (
            <button onClick={finish} disabled={busy}>
              {busy ? "Создание..." : "Создать и войти"}
            </button>
          )}
        </div>
        <div className="step-counter">Шаг {step + 1}/{TOTAL_STEPS}</div>
      </div>
    </div>
  );
}
