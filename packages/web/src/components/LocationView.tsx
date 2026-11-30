"use client";
import type { Character, ClientMessage, InventoryItem, PlayerView } from "@carnage/shared";
import { LOCATIONS, deriveStats, location } from "@carnage/shared";
import type { TabId } from "./TopMenu";

export function LocationView({
  locationId,
  online,
  cooldowns,
  character,
  inventory,
  send,
  onOpenTab,
}: {
  locationId: string;
  online: PlayerView[];
  cooldowns: { node: string; until: number }[];
  character: Character;
  inventory: InventoryItem[];
  send: (m: ClientMessage) => void;
  onOpenTab?: (t: TabId) => void;
}) {
  const loc = location(locationId);
  if (!loc) return <div className="panel">Неизвестная локация</div>;
  const now = Date.now();
  const gatherCd = loc.gather ? cooldowns.find((cd) => cd.node === loc.gather!.node) : null;
  const gatherRemain = gatherCd ? Math.max(0, gatherCd.until - now) : 0;
  const canFight = loc.type === "hall" || loc.type === "square";
  const d = deriveStats(character.base, character.level, inventory);

  return (
    <div className="panel">
      <h3>Главная</h3>
      <div style={{ marginBottom: 6 }}>
        <span className="accent">{character.name}</span>{" "}
        [<span className="val">{character.level}</span>]
      </div>
      <div className="muted" style={{ marginBottom: 6, fontSize: 12 }}>
        HP {character.hpNow}/{d.hpAll} &nbsp; MP {character.mpNow}/{d.mpAll}
      </div>

      <div className="muted" style={{ marginBottom: 2 }}>{loc.name}</div>

      <div className="muted" style={{ marginTop: 6, marginBottom: 2 }}>Перейти:</div>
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

      {onOpenTab && (
        <div className="row wrap" style={{ marginTop: 8 }}>
          {loc.type === "shop" && (
            <button onClick={() => onOpenTab("shop")}>Магазин</button>
          )}
          <button onClick={() => onOpenTab("craft")}>Крафт</button>
          <button onClick={() => onOpenTab("map")}>Карта</button>
        </div>
      )}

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
