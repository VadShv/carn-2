import Link from "next/link";

export default function NotFound() {
  return (
    <div className="landing">
      <div className="logo">КАРНАЖ</div>
      <div className="subtitle">Страница не найдена</div>
      <div className="panel" style={{ textAlign: "center" }}>
        <p className="muted">Запрашиваемая страница не существует или была перемещена.</p>
        <Link href="/">← На главную</Link>
      </div>
    </div>
  );
}
