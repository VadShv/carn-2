"use client";
import type { HitZone } from "@carnage/shared";

const ZONE_NAMES: Record<HitZone, string> = { 1: "голова", 2: "корпус", 3: "пояс", 4: "ноги" };

export function BodyZones({
  selected,
  multi,
  disabled,
  onSelect,
  label,
}: {
  selected: HitZone[];
  multi: boolean;
  disabled: boolean;
  onSelect: (z: HitZone) => void;
  label: string;
}) {
  const zones: { z: HitZone; cls: string; text: string }[] = [
    { z: 1, cls: "bz-head", text: "Голова" },
    { z: 2, cls: "bz-body", text: "Корпус" },
    { z: 3, cls: "bz-waist", text: "Пояс" },
    { z: 4, cls: "bz-legs", text: "Ноги" },
  ];

  return (
    <div className="body-zones">
      <div className="muted bz-label">{label}</div>
      <div className="bz-figure">
        {zones.map(({ z, cls, text }) => (
          <button
            key={z}
            className={`bz-zone ${cls} ${selected.includes(z) ? "bz-active" : ""}`}
            disabled={disabled}
            onClick={() => onSelect(z)}
            title={ZONE_NAMES[z]}
          >
            <span className="bz-text">{text}</span>
          </button>
        ))}
      </div>
      <div className="muted bz-hint">
        {multi ? "до 2 зон" : `выбрано: ${selected.map((z) => ZONE_NAMES[z]).join(", ")}`}
      </div>
    </div>
  );
}
