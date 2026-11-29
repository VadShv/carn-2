"use client";
import type { ClientMessage, InventoryItem } from "@carnage/shared";
import { EQUIP_SLOTS, ITEM_DEFS, SLOT_LABEL, itemDef } from "@carnage/shared";

export function Inventory({
  inventory,
  send,
  inShop,
}: {
  inventory: InventoryItem[];
  send: (m: ClientMessage) => void;
  inShop: boolean;
}) {
  const equipped = new Map<string, InventoryItem>();
  for (const it of inventory) if (it.equipped && it.slot) equipped.set(it.slot, it);
  const backpack = inventory.filter((i) => !i.equipped);

  return (
    <div className="panel">
      <h3>Инвентарь</h3>
      <table className="stat-table">
        <tbody>
          {EQUIP_SLOTS.map((slot) => {
            const it = equipped.get(slot);
            const def = it ? ITEM_DEFS[it.defId] : undefined;
            return (
              <tr key={slot}>
                <td className="label" style={{ width: 80 }}>
                  {SLOT_LABEL[slot]}
                </td>
                <td className="val">{def?.name ?? (it ? it.defId : "—")}</td>
                <td style={{ width: 48 }}>
                  {it && (
                    <button onClick={() => send({ t: "unequip", uid: it.uid })}>
                      снять
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3 style={{ marginTop: 8 }}>Рюкзак</h3>
      <table className="stat-table">
        <tbody>
          {backpack.map((it) => {
            const def = itemDef(it.defId);
            return (
              <tr key={it.uid}>
                <td className="val">
                  {def?.name ?? it.defId}
                  {it.qty > 1 ? ` ×${it.qty}` : ""}
                  {it.enchant > 0 && <span className="accent"> +{it.enchant}</span>}
                </td>
                <td style={{ width: 110 }}>
                  {def?.slot && (
                    <button onClick={() => send({ t: "equip", uid: it.uid })}>
                      надеть
                    </button>
                  )}{" "}
                  {inShop && !it.equipped && (
                    <button onClick={() => send({ t: "sell", uid: it.uid })}>
                      прод.
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
          {backpack.length === 0 && (
            <tr>
              <td className="muted">пусто</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
