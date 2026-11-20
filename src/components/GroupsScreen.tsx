"use client";

import { BellOff, ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAppData, useDeleteGroup, useReorderHabits, useSaveGroup, type GroupInput } from "@/lib/data";
import type { Group } from "@/lib/domain/types";
import { COLORS, EMOJIS } from "./HabitForm";
import { Button, Card, Empty, Header, Spinner, Toggle, inputCls } from "./ui";

export function GroupsScreen() {
  const { data, isLoading } = useAppData();
  const [editing, setEditing] = useState<GroupInput | null>(null);
  const del = useDeleteGroup();
  const reorder = useReorderHabits();

  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (!data) return null;

  const active = data.habits.filter((h) => !h.archived);
  const archived = data.habits.filter((h) => h.archived);

  function move(id: string, dir: -1 | 1) {
    const list = [...active];
    const i = list.findIndex((h) => h.id === id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    reorder.mutate(list.map((h, idx) => ({ id: h.id, sort: idx })));
  }

  return (
    <div className="space-y-4">
      <Header
        title="Grupos"
        right={
          <button
            onClick={() => setEditing({ name: "", icon: "📁", color: COLORS[4], sort: data.groups.length, notifications_enabled: true })}
            className="rounded-full bg-accent p-2.5 text-white"
            aria-label="Nuevo grupo"
          >
            <Plus className="size-5" />
          </button>
        }
      />

      {editing && <GroupEditor value={editing} onClose={() => setEditing(null)} />}

      {data.groups.length === 0 && !editing && (
        <Empty>
          <p className="mb-2 text-4xl">📁</p>
          Agrupa hábitos relacionados, por ejemplo &quot;Mañana&quot;, &quot;Gym&quot; o &quot;Noche&quot;.
        </Empty>
      )}

      <div className="space-y-2">
        {data.groups.map((g) => {
          const count = active.filter((h) => h.group_id === g.id).length;
          return (
            <Card key={g.id} className="flex items-center gap-3 p-3">
              <span className="flex size-10 items-center justify-center rounded-xl text-xl" style={{ background: `${g.color}26` }}>{g.icon}</span>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  {g.name} {!g.notifications_enabled && <BellOff className="size-3.5 text-muted" />}
                </div>
                <div className="text-xs text-muted">{count} hábito{count === 1 ? "" : "s"}</div>
              </div>
              <button onClick={() => setEditing(g)} className="p-2 text-muted" aria-label="Editar grupo"><Pencil className="size-4" /></button>
              <button
                onClick={() => confirm(`¿Eliminar el grupo "${g.name}"? Los hábitos no se borran.`) && del.mutate(g.id)}
                className="p-2 text-danger"
                aria-label="Eliminar grupo"
              >
                <Trash2 className="size-4" />
              </button>
            </Card>
          );
        })}
      </div>

      {active.length > 1 && (
        <>
          <h2 className="px-1 pt-4 text-sm font-semibold text-muted">Orden de hábitos</h2>
          <div className="space-y-1.5">
            {active.map((h, i) => (
              <div key={h.id} className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2">
                <span className="text-lg">{h.icon}</span>
                <span className="flex-1 truncate text-sm">{h.name}</span>
                <button disabled={i === 0} onClick={() => move(h.id, -1)} className="p-1 text-muted disabled:opacity-30" aria-label="Subir"><ChevronUp className="size-5" /></button>
                <button disabled={i === active.length - 1} onClick={() => move(h.id, 1)} className="p-1 text-muted disabled:opacity-30" aria-label="Bajar"><ChevronDown className="size-5" /></button>
              </div>
            ))}
          </div>
        </>
      )}

      {archived.length > 0 && (
        <>
          <h2 className="px-1 pt-4 text-sm font-semibold text-muted">Archivados</h2>
          <div className="space-y-1.5">
            {archived.map((h) => (
              <Link key={h.id} href={`/habits/${h.id}`} className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5 opacity-70">
                <span className="text-lg">{h.icon}</span>
                <span className="flex-1 truncate text-sm">{h.name}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function GroupEditor({ value, onClose }: { value: GroupInput | Group; onClose: () => void }) {
  const [g, setG] = useState<GroupInput>(value);
  const save = useSaveGroup();
  return (
    <Card className="space-y-4">
      <input autoFocus placeholder="Nombre del grupo" value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} className={inputCls} />
      <div className="grid grid-cols-8 gap-1.5">
        {["📁", "🌅", "🌙", "💪", "🧠", "💼", "🏠", "❤️", ...EMOJIS.slice(1, 9)].map((e) => (
          <button key={e} onClick={() => setG({ ...g, icon: e })} className={`aspect-square rounded-lg text-xl ${g.icon === e ? "bg-accent/20 ring-2 ring-accent" : "bg-surface-2"}`}>{e}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {COLORS.map((c) => (
          <button key={c} aria-label={c} onClick={() => setG({ ...g, color: c })} className={`size-8 rounded-full ${g.color === c ? "ring-2 ring-text ring-offset-2 ring-offset-surface" : ""}`} style={{ background: c }} />
        ))}
      </div>
      <Toggle label="Notificaciones del grupo" hint="Si se apaga, se silencian los recordatorios de todos sus hábitos" checked={g.notifications_enabled} onChange={(v) => setG({ ...g, notifications_enabled: v })} />
      <div className="flex gap-2">
        <Button variant="soft" className="flex-1" onClick={onClose}>Cancelar</Button>
        <Button
          className="flex-1"
          disabled={!g.name.trim() || save.isPending}
          onClick={async () => {
            const { id, name, icon, color, sort, notifications_enabled } = g;
            await save.mutateAsync({ id, name: name.trim(), icon, color, sort, notifications_enabled });
            onClose();
          }}
        >
          Guardar
        </Button>
      </div>
    </Card>
  );
}
