"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getToken, login, setToken } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (getToken()) router.replace("/play");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const { token } = await login({ email, password });
      setToken(token);
      router.push("/play");
    } catch (e) {
      setErr(String((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="landing col">
      <div className="logo">КАРНАЖ</div>
      <div className="subtitle">браузерная MMORPG · клон carnage.com.ru</div>
      <div className="panel">
        <h3>Вход в игру</h3>
        <form onSubmit={submit} className="col">
          <input
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          {err && <div className="bad">{err}</div>}
          <button disabled={busy}>Войти</button>
        </form>
        <div className="muted" style={{ marginTop: 8, textAlign: "center" }}>
          Нет персонажа? <Link href="/register">Создать</Link>
        </div>
      </div>
    </div>
  );
}
