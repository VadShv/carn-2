"use client";
import type { Character, ClientMessage, InventoryItem } from "@carnage/shared";
import { ITEM_DEFS, SLOT_LABEL } from "@carnage/shared";

const CLASS_EMOJI: Record<string, string> = {
  warrior: "⚔️",
  rogue: "🗡️",
  mage: "🔮",
  healer: "✨",
};

export function EquipSlots({
  character,
  inventory,
  send,
}: {
  character: Character;
  inventory: InventoryItem[];
  send: (m: ClientMessage) => void;
}) {
  const equipped = new Map<string, InventoryItem>();
  for (const it of inventory) if (it.equipped && it.slot) equipped.set(it.slot, it);

  function Slot({ slot, locked }: { slot: string; locked?: boolean }) {
    const it = equipped.get(slot);
    const def = it ? ITEM_DEFS[it.defId] : undefined;
    const label = SLOT_LABEL[slot as keyof typeof SLOT_LABEL] ?? slot;
    if (locked) {
      return <div className="slot locked" data-label="🔒" title="Заблокировано"><span className="slot-name">🔒</span></div>;
    }
    return (
      <div
        className={`slot ${it ? "filled" : "empty"}`}
        data-label={label}
        title={def?.name ?? label}
        onClick={() => { if (it) send({ t: "unequip", uid: it.uid }); }}
      >
        <span className="slot-name">{def ? def.name.slice(0, 12) : label}</span>
      </div>
    );
  }

  return (
    <div className="panel">
      <h3>Персонаж</h3>
      <div className="char-view-full">
        {/* Left column: accessories */}
        <div className="equip-col equip-left">
          <Slot slot="amulet" />
          <Slot slot="earring" />
          <Slot slot="ring1" />
          <Slot slot="ring2" />
          <Slot slot="ring3" />
          <Slot slot="bracelet" />
        </div>

        {/* Center column: main gear + avatar */}
        <div className="equip-col equip-center">
          <Slot slot="head" />
          <Slot slot="shoulder" />
          <Slot slot="armor" />
          <div className="avatar-slot">
            <div className="av">{CLASS_EMOJI[character.class] ?? "🛡️"}</div>
            <div className="nick">{character.name} [{character.level}]</div>
          </div>
          <Slot slot="weapon" />
          <Slot slot="shield" />
          <Slot slot="belt" />
          <Slot slot="pants" />
          <Slot slot="gloves" />
          <Slot slot="boots" />
          <Slot slot="cloak" />
        </div>

        {/* Right column: stones */}
        <div className="equip-col equip-right">
          <Slot slot="stone" />
          <Slot slot="stone" />
          <Slot slot="stone" />
          <Slot slot="stone" />
          <Slot slot="stone" />
          <Slot slot="stone" />
          <Slot slot="stone" />
        </div>
      </div>

      {/* Bottom row: runes + totems */}
      <div className="equip-bottom">
        <div className="equip-row">
          <Slot slot="rune" /><Slot slot="rune" /><Slot slot="rune" />
          <Slot slot="rune" /><Slot slot="rune" /><Slot slot="rune" />
        </div>
        <div className="equip-row">
          <Slot slot="totem" /><Slot slot="totem" /><Slot slot="totem" />
          <Slot slot="totem" locked /><Slot slot="totem" locked /><Slot slot="totem" locked /><Slot slot="totem" locked />
        </div>
      </div>
      <div className="muted" style={{ fontSize: 10, marginTop: 4, textAlign: "center" }}>
        Клик по слоту — снять предмет
      </div>
    </div>
  );
}
