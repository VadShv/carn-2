"use client";
import { useState } from "react";
import { useApi } from "@/lib/useApi";
import { getMarket, buyOnMarket, type MarketListing } from "@/lib/api";
import type { InventoryItem } from "@carnage/shared";

export function MarketView({ inventory, character }: { inventory: InventoryItem[]; character: { gold: number } }) {
  const { data, loading, error, reload } = useApi(() => getMarket());
  const listings: MarketListing[] = data?.listings ?? [];
  const [sellUid, setSellUid] = useState("");
  const [price, setPrice] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  async function buy(id: string) {
    setNotice(null);
    try { await buyOnMarket(id); setNotice("Куплено."); reload(); }
    catch (e) { setNotice(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div className="panel">
      <h3>Рынок</h3>
      <div className="muted" style={{ marginBottom: 6 }}>Золото: <span className="accent">{character.gold}</span></div>
      {notice && <div className="accent">{notice}</div>}
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <thead><tr><th className="muted">Продавец</th><th className="muted">Предмет</th><th className="muted">Цена</th><th></th></tr></thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id}>
                <td>{l.sellerName}</td>
                <td className="val">{l.defId}</td>
                <td className="val accent">{l.price}</td>
                <td><button onClick={() => buy(l.id)}>Купить</button></td>
              </tr>
            ))}
            {listings.length === 0 && <tr><td className="muted">Нет лотов.</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}
