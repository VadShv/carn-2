"use client";
import type { Character, InventoryItem } from "@carnage/shared";
import { CLASS_LABEL, deriveStats, levelFromExp } from "@carnage/shared";

const ALIGN_LABEL: Record<string, string> = {
  light: "Свет",
  dark: "Тьма",
  neutral: "Нейтрал",
};

function Bar({ now, all, cls }: { now: number; all: number; cls: string }) {
  const pct = Math.max(0, Math.min(100, (now / Math.max(1, all)) * 100));
  return (
    <div className={`bar bar-${cls}`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function CharacterSheet({
  character,
  inventory,
}: {
  character: Character;
  inventory: InventoryItem[];
}) {
  const d = deriveStats(character.base, character.level, inventory);
  const lv = levelFromExp(character.exp);

  return (
    <div className="panel">
      <h3>
        {character.name} [{character.level}]
      </h3>
      <table className="stat-table">
        <tbody>
          <tr>
            <td className="label">Класс</td>
            <td className="val">{CLASS_LABEL[character.class]}</td>
          </tr>
          <tr>
            <td className="label">Склонность</td>
            <td className="val">{ALIGN_LABEL[character.align] ?? character.align}</td>
          </tr>
          <tr>
            <td className="label">HP</td>
            <td className="val">
              {character.hpNow}/{d.hpAll}
            </td>
          </tr>
          <tr>
            <td className="label">PW</td>
            <td className="val">
              {character.mpNow}/{d.mpAll}
            </td>
          </tr>
          <tr>
            <td className="label">Сила</td>
            <td className="val">{character.base.sila}</td>
          </tr>
          <tr>
            <td className="label">Ловкость</td>
            <td className="val">{character.base.lovkost}</td>
          </tr>
          <tr>
            <td className="label">Интуиция</td>
            <td className="val">{character.base.intua}</td>
          </tr>
          <tr>
            <td className="label">Выносл.</td>
            <td className="val">{character.base.vinosl}</td>
          </tr>
          <tr>
            <td className="label">Урон</td>
            <td className="val">
              {d.minDmg}-{d.maxDmg}
            </td>
          </tr>
          <tr>
            <td className="label">Крит</td>
            <td className="val">{(d.crit * 100).toFixed(0)}%</td>
          </tr>
          <tr>
            <td className="label">Уверт.</td>
            <td className="val">{(d.uvorot * 100).toFixed(0)}%</td>
          </tr>
          <tr>
            <td className="label">Броня</td>
            <td className="val">
              г{d.armor.head} к{d.armor.body} п{d.armor.waist} н{d.armor.legs}
            </td>
          </tr>
          <tr>
            <td className="label">Золото</td>
            <td className="val accent">{character.gold}</td>
          </tr>
          <tr>
            <td className="label">Опыт</td>
            <td className="val">
              {lv.expInto}/{lv.expNeeded}
            </td>
          </tr>
        </tbody>
      </table>
      <div style={{ marginTop: 6 }}>
        <span className="muted">HP</span> <Bar now={character.hpNow} all={d.hpAll} cls="hp" />
      </div>
      <div style={{ marginTop: 3 }}>
        <span className="muted">PW</span> <Bar now={character.mpNow} all={d.mpAll} cls="pw" />
      </div>
      <div style={{ marginTop: 3 }}>
        <span className="muted">XP</span>{" "}
        <Bar now={lv.expInto} all={lv.expNeeded} cls="xp" />
      </div>
    </div>
  );
}
