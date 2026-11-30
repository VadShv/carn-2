"use client";
import type { ClientMessage, InventoryItem, ItemDef, StatBonuses } from "@carnage/shared";
import { EQUIP_SLOTS, ITEM_DEFS, SLOT_LABEL, itemDef } from "@carnage/shared";

const BONUS_LABEL: Record<keyof StatBonuses, string> = {
  sila: "Сила",
  lovkost: "Ловкость",
  intua: "Инстинкт",
  vinosl: "Выносливость",
  hp: "Уровень жизни",
  mp: "Уровень маны",
  crit: "Крит",
  uvorot: "Уворот",
  parir: "Парирование",
  antiCrit: "Антикрит",
  antiUvorot: "Антиуворот",
  antiParir: "Антипарирование",
};

const PERCENT_BONUSES = new Set<keyof StatBonuses>(["crit", "uvorot", "parir", "antiCrit", "antiUvorot", "antiParir"]);

function ItemDetailCard({
  def,
  item,
  actions,
}: {
  def: ItemDef;
  item: InventoryItem;
  actions: React.ReactNode;
}) {
  const curDur = item.durability ?? def.durability ?? 100;
  const maxDur = def.durability ?? 100;

  const reqLines: string[] = [];
  if (def.req) {
    if (def.req.sila) reqLines.push(`Сила: ${def.req.sila}`);
    if (def.req.lovkost) reqLines.push(`Ловкость: ${def.req.lovkost}`);
    if (def.req.intua) reqLines.push(`Инстинкт: ${def.req.intua}`);
    if (def.req.vinosl) reqLines.push(`Жизнеспособность: ${def.req.vinosl}`);
  }

  const propLines: string[] = [];
  if (def.dmg) {
    propLines.push(`Минимальный урон: +${def.dmg.min}`);
    propLines.push(`Максимальный урон: +${def.dmg.max}`);
  }
  if (def.armor) {
    if (def.armor.head) propLines.push(`Броня головы: ${def.armor.head}`);
    if (def.armor.body) propLines.push(`Броня корпуса: ${def.armor.body}`);
    if (def.armor.waist) propLines.push(`Броня пояса: ${def.armor.waist}`);
    if (def.armor.legs) propLines.push(`Броня ног: ${def.armor.legs}`);
  }
  if (def.bonuses) {
    for (const key of Object.keys(def.bonuses) as (keyof StatBonuses)[]) {
      const v = def.bonuses[key];
      if (v === undefined || v === 0) continue;
      const label = BONUS_LABEL[key];
      if (PERCENT_BONUSES.has(key)) propLines.push(`${label}: +${Math.round(v * 100)}%`);
      else propLines.push(`${label}: +${v}`);
    }
  }

  return (
    <div
      className="panel"
      style={{ padding: 6, marginBottom: 6, background: "var(--panel2)" }}
    >
      <div style={{ fontWeight: "bold" }}>
        {def.name}
        {item.qty > 1 ? ` ×${item.qty}` : ""}
        {item.enchant > 0 && <span className="accent"> +{item.enchant}</span>}
      </div>
      <div className="muted" style={{ fontSize: 11 }}>(Масса: {def.mass ?? 1})</div>
      {def.price !== undefined && (
        <div className="muted" style={{ fontSize: 11 }}>Цена: {def.price} фл.</div>
      )}
      {def.slot && (
        <div className="muted" style={{ fontSize: 11 }}>Долговечность: {curDur}/{maxDur}</div>
      )}
      {reqLines.length > 0 && (
        <>
          <div className="muted" style={{ fontSize: 11 }}>Требования:</div>
          {reqLines.map((l, i) => (
            <div key={i} className="muted" style={{ fontSize: 11, paddingLeft: 8 }}>{l}</div>
          ))}
        </>
      )}
      {propLines.length > 0 && (
        <>
          <div className="accent" style={{ fontSize: 11 }}>Свойства:</div>
          {propLines.map((l, i) => (
            <div key={i} className="accent" style={{ fontSize: 11, paddingLeft: 8 }}>{l}</div>
          ))}
        </>
      )}
      <div className="row" style={{ marginTop: 4, gap: 4 }}>
        {actions}
      </div>
    </div>
  );
}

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
            const curDur = it && def ? (it.durability ?? def.durability ?? 100) : 0;
            const maxDur = def?.durability ?? 100;
            return (
              <tr key={slot}>
                <td className="label" style={{ width: 80 }}>
                  {SLOT_LABEL[slot]}
                </td>
                <td className="val">
                  {def?.name ?? (it ? it.defId : "—")}
                  {def && it && (
                    <span className="muted" style={{ fontSize: 10, marginLeft: 4 }}>
                      (М:{def.mass ?? 1} Д:{curDur}/{maxDur})
                    </span>
                  )}
                </td>
                <td style={{ width: 48 }}>
                  {it && (
                    <button onClick={() => send({ t: "unequip", uid: it.uid })}>снять</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3 style={{ marginTop: 8 }}>Рюкзак</h3>
      {backpack.map((it) => {
        const def = itemDef(it.defId);
        if (!def) {
          return (
            <div key={it.uid} className="muted" style={{ fontSize: 11 }}>
              {it.defId}
            </div>
          );
        }
        return (
          <ItemDetailCard
            key={it.uid}
            def={def}
            item={it}
            actions={
              <>
                {def.slot && (
                  <button
                    style={{ padding: "1px 6px", fontSize: 10 }}
                    onClick={() => send({ t: "equip", uid: it.uid })}
                  >
                    надеть
                  </button>
                )}
                {inShop && !it.equipped && (
                  <button
                    style={{ padding: "1px 6px", fontSize: 10 }}
                    onClick={() => send({ t: "sell", uid: it.uid })}
                  >
                    продать
                  </button>
                )}
              </>
            }
          />
        );
      })}
      {backpack.length === 0 && <div className="muted">пусто</div>}
    </div>
  );
}
