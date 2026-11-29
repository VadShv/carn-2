"use client";
import type { ClientMessage, InventoryItem } from "@carnage/shared";
import { itemDef } from "@carnage/shared";
import { getCraft } from "@/lib/api";
import { useApi } from "@/lib/useApi";

function haveQty(inventory: InventoryItem[], defId: string): number {
  return inventory.find((i) => i.defId === defId)?.qty ?? 0;
}

export function CraftView({
  inventory,
  send,
}: {
  inventory: InventoryItem[];
  send: (m: ClientMessage) => void;
}) {
  const { data, loading, error } = useApi(() => getCraft());
  const recipes = data?.recipes ?? [];

  return (
    <div className="panel">
      <h3>Крафт</h3>
      {loading && <div className="muted">Загрузка…</div>}
      {error && <div className="bad">Ошибка: {error}</div>}
      {!loading && !error && (
        <table className="stat-table">
          <tbody>
            {recipes.map((r) => {
              const can = r.inputs.every((inp) => haveQty(inventory, inp.defId) >= inp.qty);
              const resultName = r.resultName ?? itemDef(r.result)?.name ?? r.result;
              return (
                <tr key={r.id}>
                  <td className="val">
                    <b>{r.label}</b>
                    <div className="accent" style={{ fontSize: 11 }}>
                      → {resultName}{r.resultQty > 1 ? ` ×${r.resultQty}` : ""}
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {r.inputs
                        .map((i) => {
                          const name = i.name ?? itemDef(i.defId)?.name ?? i.defId;
                          const have = haveQty(inventory, i.defId);
                          return `${name}×${i.qty} (${have})`;
                        })
                        .join(", ")}
                    </div>
                  </td>
                  <td style={{ width: 64 }}>
                    <button
                      disabled={!can}
                      onClick={() => send({ t: "craft", recipeId: r.id })}
                    >
                      крафт
                    </button>
                  </td>
                </tr>
              );
            })}
            {recipes.length === 0 && (
              <tr><td className="muted">нет рецептов</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
