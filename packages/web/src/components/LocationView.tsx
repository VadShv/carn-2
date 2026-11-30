"use client";
import type { Character, ClientMessage, InventoryItem, PlayerView } from "@carnage/shared";
import { LOCATIONS, deriveStats, location, levelFromExp, ITEM_DEFS, itemDef } from "@carnage/shared";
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
  const lv = levelFromExp(character.exp);
  const equipped = inventory.filter((i) => i.equipped);

  function ItemCard({ item }: { item: InventoryItem }) {
    const def = itemDef(item.defId);
    if (!def) return null;
    return (
      <div className="panel" style={{ background: "#1c1815", marginBottom: 4, padding: 6 }}>
        <div style={{ fontWeight: "bold" }}>{def.name}</div>
        <div className="muted" style={{ fontSize: 11 }}>(Масса: {def.mass ?? 1})</div>
        <div className="muted" style={{ fontSize: 11 }}>Цена: {def.price ?? 0} фл.</div>
        <div className="muted" style={{ fontSize: 11 }}>Долговечность: {(item as any).durability ?? 100}/100</div>
        {def.req && (
          <>
            <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>Требования:</div>
            <div className="muted" style={{ fontSize: 11, paddingLeft: 8 }}>
              Сила: {def.req.sila ?? 0} Ловкость: {def.req.lovkost ?? 0} Инстинкт: {def.req.intua ?? 0} Жизнеспособность: {def.req.vinosl ?? 0}
            </div>
          </>
        )}
        <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>Свойства:</div>
        <div className="muted" style={{ fontSize: 11, paddingLeft: 8 }}>
          {def.dmg && <>Минимальный урон: +{def.dmg.min} Максимальный урон: +{def.dmg.max}</>}
          {def.bonuses?.hp && <>Уровень жизни: +{def.bonuses.hp} </>}
          {def.bonuses?.vinosl && <>Выносливость: +{def.bonuses.vinosl} </>}
          {def.bonuses?.sila && <>Сила: +{def.bonuses.sila} </>}
          {def.bonuses?.lovkost && <>Ловкость: +{def.bonuses.lovkost} </>}
          {def.bonuses?.intua && <>Интуиция: +{def.bonuses.intua} </>}
          {def.armor && <>Броня головы: {def.armor.head ?? 0} Броня корпуса: {def.armor.body ?? 0} Броня пояса: {def.armor.waist ?? 0} Броня ног: {def.armor.legs ?? 0}</>}
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <h3>Главная</h3>
      <div style={{ marginBottom: 6 }}>
        <span className="accent">{character.name}</span> [<span className="val">{character.level}</span>]
      </div>

      {/* Item cards */}
      {equipped.map((item) => <ItemCard key={item.uid} item={item} />)}

      {/* Состояние */}
      <h3 style={{ marginTop: 10 }}>Состояние</h3>
      <table className="stat-table">
        <tbody>
          <tr><td className="label">Бои:</td><td className="val">1 0 0</td></tr>
          <tr><td className="label">Опыт:</td><td className="val">{character.exp} ({lv.expNeeded})</td></tr>
          <tr><td className="label">Доблесть:</td><td className="val">0.00 (503.43) [0]</td></tr>
          <tr><td className="label">Карма:</td><td className="val">0.00 (7.51) [0]</td></tr>
          <tr><td className="label">КБО:</td><td className="val">100%</td></tr>
          <tr><td className="label">ПС:</td><td className="val">0</td></tr>
        </tbody>
      </table>

      {/* Финансы */}
      <h3 style={{ marginTop: 10 }}>Финансы</h3>
      <table className="stat-table">
        <tbody>
          <tr><td className="label">Флоринов:</td><td className="val">{character.gold.toFixed(2)}</td></tr>
          <tr><td className="label">Сестерциев:</td><td className="val">0.00</td></tr>
          <tr><td className="label">Финансовых операций:</td><td className="val">50</td></tr>
        </tbody>
      </table>

      {/* Характеристики */}
      <h3 style={{ marginTop: 10 }}>Характеристики</h3>
      <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>Возможных обучений: 1</div>
      <table className="stat-table">
        <tbody>
          <tr><td className="label">Сила:</td><td className="val">{character.base.sila} ({character.base.sila} - 0)</td></tr>
          <tr><td className="label">Ловкость:</td><td className="val">{character.base.lovkost} ({character.base.lovkost} - 0)</td></tr>
          <tr><td className="label">Инстинкт:</td><td className="val">{character.base.intua} ({character.base.intua} - 0)</td></tr>
          <tr><td className="label">Жизнеспособность:</td><td className="val">{character.base.vinosl} ({character.base.vinosl} - 0)</td></tr>
        </tbody>
      </table>

      {/* Параметры */}
      <h3 style={{ marginTop: 10 }}>Параметры</h3>
      <table className="stat-table">
        <tbody>
          <tr><td className="label">Уровень жизни:</td><td className="val">+{d.hpAll - 10 - character.base.vinosl * 5 - character.level * 10}</td></tr>
          <tr><td className="label">Уровень выносливости:</td><td className="val">+5</td></tr>
          <tr><td className="label">Урон:</td><td className="val">{d.minDmg} - {d.maxDmg}</td></tr>
          <tr><td className="label">Броня головы:</td><td className="val">{d.armor.head}</td></tr>
          <tr><td className="label">Броня корпуса:</td><td className="val">{d.armor.body}</td></tr>
          <tr><td className="label">Броня пояса:</td><td className="val">{d.armor.waist}</td></tr>
          <tr><td className="label">Броня ног:</td><td className="val">{d.armor.legs}</td></tr>
          <tr><td className="label">Аура:</td><td className="val">0</td></tr>
          <tr><td className="label">Критический удар:</td><td className="val">{Math.round(d.crit * 100)}%</td></tr>
          <tr><td className="label">Против критич-го удара:</td><td className="val">{Math.round(d.antiCrit * 100)}%</td></tr>
          <tr><td className="label">Увертывание:</td><td className="val">{Math.round(d.uvorot * 100)}%</td></tr>
          <tr><td className="label">Против увертывания:</td><td className="val">{Math.round(d.antiUvorot * 100)}%</td></tr>
        </tbody>
      </table>

      {/* Комплекты */}
      <h3 style={{ marginTop: 10 }}>Комплекты</h3>
      <div className="row" style={{ marginBottom: 4 }}>
        <button>[ Запомнить комплект ]</button>
      </div>
      <div className="muted" style={{ fontSize: 11 }}>У вас нет сохраненных комплектов</div>

      {/* Реферальная программа */}
      <h3 style={{ marginTop: 10 }}>Реферальная программа</h3>
      <div className="muted" style={{ fontSize: 11 }}>Обмен очков</div>
      <div className="muted" style={{ fontSize: 11 }}>Очков в наличии: 0</div>
      <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
        Ссылка: http://r.carnage.com.ru/?{character.id.slice(0, 10)}
      </div>

      {/* Location transitions */}
      <h3 style={{ marginTop: 10 }}>{loc.name}</h3>
      <div className="muted" style={{ marginBottom: 2 }}>Перейти:</div>
      <div className="row wrap">
        {loc.exits.map((to) => (
          <button key={to} onClick={() => send({ t: "move", to })}>→ {LOCATIONS[to]?.name ?? to}</button>
        ))}
      </div>

      {loc.gather && (
        <div style={{ marginTop: 8 }}>
          <button disabled={gatherRemain > 0} onClick={() => send({ t: "gather" })}>
            {gatherRemain > 0 ? `Отдых ${Math.ceil(gatherRemain / 1000)}с` : loc.gather.label}
          </button>
        </div>
      )}

      {canFight && (
        <div style={{ marginTop: 8 }}>
          <button onClick={() => send({ t: "botFight" })}>Бой с тренером</button>
        </div>
      )}

      {onOpenTab && (
        <div className="row wrap" style={{ marginTop: 8 }}>
          {loc.type === "shop" && <button onClick={() => onOpenTab("shop")}>Магазин</button>}
          <button onClick={() => onOpenTab("craft")}>Крафт</button>
          <button onClick={() => onOpenTab("map")}>Карта</button>
        </div>
      )}

      <h3 style={{ marginTop: 10 }}>Кто здесь ({online.length})</h3>
      <table className="stat-table">
        <tbody>
          {online.filter((p) => p.id !== character.id).map((p) => (
            <tr key={p.id}>
              <td className="val">{p.name} [{p.level}]</td>
              <td style={{ width: 60 }}><button onClick={() => send({ t: "challenge", targetId: p.id })}>вызов</button></td>
            </tr>
          ))}
          {online.length <= 1 && <tr><td className="muted">никого</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
