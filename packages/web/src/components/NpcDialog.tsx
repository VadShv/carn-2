"use client";
import { useState } from "react";
import type { ClientMessage } from "@carnage/shared";
import { getNpc, getNpcList, postNpc, type NpcInfo } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function NpcDialog({ send }: { send: (m: ClientMessage) => void }) {
  const { data: listData, loading: listLoading, error: listError } = useApi(() => getNpcList());
  const npcs: NpcInfo[] = listData?.npcs ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  const { data, loading, error } = useApi(
    () => (selected ? getNpc(selected) : Promise.resolve(null as unknown as NpcInfo)),
    [selected],
  );
  const npc: NpcInfo | null = data;
  const [notice, setNotice] = useState<string | null>(null);

  async function action(aId: string, label: string) {
    if (!selected) return;
    setNotice(null);
    if (aId === "fight") {
      send({ t: "botFight" });
      setNotice("Вы вызвали NPC на бой.");
      return;
    }
    try {
      await postNpc(selected, { action: aId });
      setNotice(`${label}: выполнено.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
    }
  }

  if (listLoading) return <div className="panel"><div className="muted">Загрузка…</div></div>;
  if (listError) return <div className="panel"><div className="bad">Ошибка: {listError}</div></div>;
  if (npcs.length === 0) return null;

  return (
    <div className="panel">
      <h3>NPC</h3>
      <div className="row wrap" style={{ marginBottom: 6 }}>
        {npcs.map((n) => (
          <button
            key={n.id}
            className={selected === n.id ? "active" : ""}
            onClick={() => setSelected(n.id)}
          >
            {n.name}
          </button>
        ))}
      </div>

      {!selected && <div className="muted">Выберите NPC для общения.</div>}

      {selected && loading && <div className="muted">Загрузка…</div>}
      {selected && error && <div className="bad">Ошибка: {error}</div>}
      {selected && npc && !loading && (
        <>
          <div className="log" style={{ maxHeight: 120 }}>
            <div className="accent"><b>{npc.name}</b></div>
            <div>{npc.dialog ?? npc.text ?? "…"}</div>
          </div>
          <div className="row wrap" style={{ marginTop: 6 }}>
            {(npc.actions ?? [
              { id: "fight", label: "Бой" },
              { id: "heal", label: "Лечение" },
              { id: "shop", label: "Товары" },
            ]).map((a) => (
              <button key={a.id} onClick={() => action(a.id, a.label)}>{a.label}</button>
            ))}
          </div>
        </>
      )}
      {notice && <div className="muted" style={{ marginTop: 6 }}>{notice}</div>}
    </div>
  );
}
