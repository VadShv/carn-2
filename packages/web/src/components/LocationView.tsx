"use client";
import type { Character, ClientMessage, InventoryItem, PlayerView } from "@carnage/shared";
import { CRAFT_RECIPES, ITEM_DEFS, LOCATIONS, canCraft, itemDef, location } from "@carnage/shared";

const SHOP_ITEMS = [
  "knife", "sword", "axe", "staff", "cap", "helm", "leather", "plate",
  "shield_w", "boots_l", "belt_l", "ring_str", "amulet_hp", "hp_pot", "mp_pot",
];

export function LocationView({
  locationId,
  online,
  cooldowns,
  character,
  inventory,
  send,
}: {
  locationId: string;
  online: PlayerView[];
  cooldowns: { node: string; until: number }[];
  character: Character;
  inventory: InventoryItem[];
  send: (m: ClientMessage) => void;
}) {
  const loc = location(locationId);
  if (!loc) return <div className="panel">Неизвестная локация</div>;
  const now = Date.now();
  const gatherCd = loc.gather ? cooldowns.find((c) => c.node === loc.gather!.node) : null;
  const gatherRemain = gatherCd ? Math.max(0, gatherCd.until - now) : 0;
  const canFight = loc.type === "hall" || loc.type === "square";

  return (
    <div className="panel">
      <h3>{loc.name}</h3>
      <div className="muted" style={{ marginBottom: 4, fontSize: 11 }}>
        Тип: {loc.type}
      </div>

      <div className="muted" style={{ marginBottom: 4 }}>Переходы:</div>
      <div className="row wrap">
        {loc.exits.map((to) => (
          <button key={to} onClick={() => send({ t: "move", to })}>
            → {LOCATIONS[to]?.name ?? to}
          </button>
        ))}
      </div>

      {loc.gather && (
        <div style={{ marginTop: 8 }}>
          <button disabled={gatherRemain > 0} onClick={() => send({ t: "gather" })}>
            {gatherRemain > 0
              ? `Отдых ${Math.ceil(gatherRemain / 1000)}с`
              : loc.gather.label}
          </button>
        </div>
      )}

      {canFight && (
        <div style={{ marginTop: 8 }}>
          <button onClick={() => send({ t: "botFight" })}>
            Тренировочный бой с ботом
          </button>
        </div>
      )}

      {loc.type === "shop" && (
        <>
          <h3 style={{ marginTop: 10 }}>Магазин</h3>
          <table className="stat-table">
            <tbody>
              {SHOP_ITEMS.map((id) => {
                const def = ITEM_DEFS[id];
                if (!def) return null;
                return (
                  <tr key={id}>
                    <td className="val">{def.name}</td>
                    <td className="muted">{def.price} з.</td>
                    <td style={{ width: 60 }}>
                      <button
                        disabled={character.gold < (def.price ?? 0)}
                        onClick={() => send({ t: "buy", defId: id })}
                      >
                        купить
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}

      <h3 style={{ marginTop: 10 }}>Крафт</h3>
      <table className="stat-table">
        <tbody>
          {CRAFT_RECIPES.map((r) => {
            const ok = canCraft(inventory, r);
            return (
              <tr key={r.id}>
                <td className="val">{r.label}</td>
                <td className="muted">
                  {r.inputs
                    .map((i) => `${itemDef(i.defId)?.name ?? i.defId}×${i.qty}`)
                    .join(", ")}
                </td>
                <td style={{ width: 60 }}>
                  <button
                    disabled={!ok}
                    onClick={() => send({ t: "craft", recipeId: r.id })}
                  >
                    крафт
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3 style={{ marginTop: 10 }}>Кто здесь ({online.length})</h3>
      <table className="stat-table">
        <tbody>
          {online
            .filter((p) => p.id !== character.id)
            .map((p) => (
              <tr key={p.id}>
                <td className="val">
                  {p.name} [{p.level}]
                </td>
                <td style={{ width: 60 }}>
                  <button onClick={() => send({ t: "challenge", targetId: p.id })}>
                    вызов
                  </button>
                </td>
              </tr>
            ))}
          {online.length <= 1 && (
            <tr>
              <td className="muted">никого</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
