"use client";
import type { Character, ClientMessage, InventoryItem } from "@carnage/shared";
import { itemDef } from "@carnage/shared";
import { getShop, type ShopItem } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function ShopView({
  character,
  inventory,
  send,
}: {
  character: Character;
  inventory: InventoryItem[];
  send: (m: ClientMessage) => void;
}) {
  const { data, loading, error } = useApi(() => getShop());
  const items: ShopItem[] = data?.items ?? [];
  const backpack = inventory.filter((i) => !i.equipped);

  return (
    <div className="panel">
      <h3>Магазин</h3>
      <div className="muted" style={{ marginBottom: 6 }}>
        Золото: <span className="accent">{character.gold}</span>
      </div>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <tbody>
            {items.map((it) => (
              <tr key={it.defId}>
                <td className="val">
                  {it.name}
                  {it.lvl ? <span className="muted"> ур.{it.lvl}</span> : null}
                </td>
                <td className="muted" style={{ maxWidth: 120 }}>
                  {it.stats ?? it.slot ?? ""}
                </td>
                <td className="val accent" style={{ width: 60 }}>{it.price} з.</td>
                <td style={{ width: 64 }}>
                  <button
                    disabled={character.gold < it.price}
                    onClick={() => send({ t: "buy", defId: it.defId })}
                  >
                    купить
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td className="muted">нет товаров</td></tr>
            )}
          </tbody>
        </table>
      )}

      <h3 style={{ marginTop: 10 }}>Продать из рюкзака</h3>
      <table className="stat-table">
        <tbody>
          {backpack.map((it) => {
            const def = itemDef(it.defId);
            const price = def?.price ?? 0;
            return (
              <tr key={it.uid}>
                <td className="val">
                  {def?.name ?? it.defId}
                  {it.qty > 1 ? ` ×${it.qty}` : ""}
                </td>
                <td className="val accent" style={{ width: 60 }}>{price} з.</td>
                <td style={{ width: 64 }}>
                  <button onClick={() => send({ t: "sell", uid: it.uid })}>прод.</button>
                </td>
              </tr>
            );
          })}
          {backpack.length === 0 && (
            <tr><td className="muted">рюкзак пуст</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
