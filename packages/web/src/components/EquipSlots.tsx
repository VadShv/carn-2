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

  function Slot({ slot }: { slot: string }) {
    const it = equipped.get(slot);
    const def = it ? ITEM_DEFS[it.defId] : undefined;
    return (
      <div
        className={`slot ${it ? "filled" : "empty"}`}
        data-label={SLOT_LABEL[slot as keyof typeof SLOT_LABEL] ?? slot}
        title={def?.name ?? SLOT_LABEL[slot as keyof typeof SLOT_LABEL] ?? slot}
        onClick={() => {
          if (it) send({ t: "unequip", uid: it.uid });
        }}
      >
        {def ? (
          <span className="slot-name">{def.name}</span>
        ) : (
          <span className="slot-name">{SLOT_LABEL[slot as keyof typeof SLOT_LABEL] ?? slot}</span>
        )}
      </div>
    );
  }

  return (
    <div className="panel">
      <h3>Персонаж</h3>
      <div className="char-view">
        <Slot slot="head" />
        <div className="slot" style={{ visibility: "hidden" }} />
        <Slot slot="ring1" />

        <Slot slot="armor" />
        <div className="avatar-slot">
          <div className="av">{CLASS_EMOJI[character.class] ?? "🛡️"}</div>
          <div className="nick">
            {character.name} [{character.level}]
          </div>
        </div>
        <Slot slot="weapon" />

        <Slot slot="belt" />
        <Slot slot="cloak" />
        <Slot slot="shield" />

        <Slot slot="boots" />
        <Slot slot="amulet" />
        <Slot slot="ring2" />
      </div>
      <div className="muted" style={{ fontSize: 10, marginTop: 4, textAlign: "center" }}>
        Клик по слоту — снять предмет
      </div>
    </div>
  );
}
