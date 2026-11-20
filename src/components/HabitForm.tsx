"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { useAppData, useSaveHabit, type HabitInput } from "@/lib/data";
import { todayKey } from "@/lib/domain/dates";
import type { Habit, HabitKind, Schedule } from "@/lib/domain/types";
import { Button, Chip, Field, Header, Toggle, inputCls } from "./ui";

export const COLORS = ["#22c55e", "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#d946ef", "#ec4899", "#f43f5e", "#f97316", "#eab308", "#84cc16", "#64748b"];
export const EMOJIS = ["✅", "💧", "🏃", "🏋️", "🧘", "📚", "✍️", "🛏️", "🍎", "🥗", "💊", "🦷", "🚿", "🧹", "💻", "🎯", "🧠", "🎸", "🎨", "🌱", "☀️", "🌙", "🚭", "🍺", "📵", "🍬", "💰", "📞", "🙏", "❤️", "🐶", "🚶", "🚴", "🏊", "⚽", "🧴", "📝", "⏰", "🧺", "🍳"];

const KINDS: { value: HabitKind; label: string; hint: string }[] = [
  { value: "check", label: "Sí / No", hint: "Lo hiciste o no" },
  { value: "count", label: "Cantidad", hint: "Ej. 8 vasos de agua" },
  { value: "timer", label: "Tiempo", hint: "Con cronómetro" },
  { value: "checklist", label: "Checklist", hint: "Varias sub-tareas" },
];

const SCHEDULES: { value: Schedule["type"]; label: string }[] = [
  { value: "daily", label: "Diario" },
  { value: "weekdays", label: "Días de la semana" },
  { value: "per_week", label: "X por semana" },
  { value: "monthdays", label: "Días del mes" },
  { value: "per_month", label: "X por mes" },
  { value: "interval", label: "Cada N" },
];

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const WEEK_LABELS: Record<number, string> = { 0: "D", 1: "L", 2: "M", 3: "X", 4: "J", 5: "V", 6: "S" };

function defaultSchedule(t: Schedule["type"]): Schedule {
  switch (t) {
    case "daily":
      return { type: "daily" };
    case "weekdays":
      return { type: "weekdays", days: [1, 2, 3, 4, 5] };
    case "monthdays":
      return { type: "monthdays", days: [1] };
    case "per_week":
      return { type: "per_week", times: 3 };
    case "per_month":
      return { type: "per_month", times: 10 };
    case "interval":
      return { type: "interval", every: 2, unit: "day" };
  }
}

export function HabitForm({ habit }: { habit?: Habit }) {
  const router = useRouter();
  const { data } = useAppData();
  const save = useSaveHabit();
  const blank = (): HabitInput => ({
        group_id: null,
        name: "",
        description: null,
        icon: "✅",
        color: COLORS[4],
        kind: "check",
        goal_type: "build",
        goal: 1,
        unit: null,
        schedule: { type: "daily" },
        start_date: todayKey(),
        reminders: [],
        checklist: [],
        exclude_from_progress: false,
        archived: false,
        sort: data?.habits.length ?? 0,
  });
  const [f, setF] = useState<HabitInput>(() => habit ?? blank());
  const [err, setErr] = useState<string | null>(null);

  // Next.js keeps visited pages mounted but hidden (React <Activity>), so the "new habit"
  // form would reappear with the previous draft. Reset it whenever the page is hidden.
  useLayoutEffect(() => {
    if (habit) return;
    return () => {
      setF(blank());
      setErr(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habit]);
  const set = <K extends keyof HabitInput>(k: K, v: HabitInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const s = f.schedule;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!f.name.trim()) return setErr("Ponle un nombre");
    if (f.kind === "checklist" && f.checklist.filter((c) => c.trim()).length === 0) return setErr("Agrega al menos una tarea");
    if (s.type === "weekdays" && s.days.length === 0) return setErr("Elige al menos un día");
    if (s.type === "monthdays" && s.days.length === 0) return setErr("Elige al menos un día del mes");
    const payload: HabitInput = {
      ...f,
      name: f.name.trim(),
      goal: f.kind === "check" || f.kind === "checklist" ? 1 : Math.max(0.1, Number(f.goal) || 1),
      checklist: f.kind === "checklist" ? f.checklist.map((c) => c.trim()).filter(Boolean) : [],
      reminders: [...new Set(f.reminders.filter(Boolean))].sort(),
    };
    delete (payload as Partial<Habit>).created_at;
    try {
      const saved = await save.mutateAsync(payload);
      if (!habit) setF(blank());
      router.replace(`/habits/${saved.id}`);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6 pb-8">
      <Header title={habit ? "Editar hábito" : "Nuevo hábito"} back />

      <div className="flex items-center gap-3">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl text-3xl" style={{ background: `${f.color}26` }}>
          {f.icon}
        </div>
        <input autoFocus={!habit} placeholder="Nombre del hábito" value={f.name} onChange={(e) => set("name", e.target.value)} className={`${inputCls} text-lg font-semibold`} />
      </div>

      <Field label="Tipo">
        <div className="grid grid-cols-2 gap-2">
          <Chip active={f.goal_type === "build"} onClick={() => set("goal_type", "build")}>🌱 Crear hábito</Chip>
          <Chip active={f.goal_type === "quit"} onClick={() => setF((p) => ({ ...p, goal_type: "quit", kind: "check" }))}>🚫 Dejar un vicio</Chip>
        </div>
      </Field>

      {f.goal_type === "build" && (
        <Field label="Cómo se mide">
          <div className="grid grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button
                type="button"
                key={k.value}
                onClick={() => set("kind", k.value)}
                className={`rounded-xl border p-3 text-left transition ${f.kind === k.value ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
              >
                <div className="text-sm font-semibold">{k.label}</div>
                <div className="text-xs text-muted">{k.hint}</div>
              </button>
            ))}
          </div>
        </Field>
      )}

      {f.kind === "count" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Meta diaria">
            <input type="number" inputMode="decimal" min={0.1} step="any" value={f.goal} onChange={(e) => set("goal", Number(e.target.value))} className={inputCls} />
          </Field>
          <Field label="Unidad">
            <input placeholder="vasos, páginas..." value={f.unit ?? ""} onChange={(e) => set("unit", e.target.value || null)} className={inputCls} />
          </Field>
        </div>
      )}

      {f.kind === "timer" && (
        <Field label="Meta diaria (minutos)">
          <input type="number" inputMode="numeric" min={1} value={f.goal} onChange={(e) => set("goal", Number(e.target.value))} className={inputCls} />
        </Field>
      )}

      {f.kind === "checklist" && (
        <Field label="Tareas">
          <div className="space-y-2">
            {f.checklist.map((c, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={c}
                  placeholder={`Tarea ${i + 1}`}
                  onChange={(e) => set("checklist", f.checklist.map((x, j) => (j === i ? e.target.value : x)))}
                  className={inputCls}
                />
                <button type="button" onClick={() => set("checklist", f.checklist.filter((_, j) => j !== i))} className="px-2 text-muted" aria-label="Quitar tarea">
                  <X className="size-5" />
                </button>
              </div>
            ))}
            <Button type="button" variant="soft" className="w-full" onClick={() => set("checklist", [...f.checklist, ""])}>
              <Plus className="mr-1 inline size-4" /> Agregar tarea
            </Button>
          </div>
        </Field>
      )}

      <Field label="Frecuencia">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {SCHEDULES.map((o) => (
            <Chip key={o.value} active={s.type === o.value} onClick={() => set("schedule", defaultSchedule(o.value))}>
              {o.label}
            </Chip>
          ))}
        </div>
      </Field>

      {s.type === "weekdays" && (
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK.map((d) => {
            const on = s.days.includes(d);
            return (
              <button
                type="button"
                key={d}
                onClick={() => set("schedule", { ...s, days: on ? s.days.filter((x) => x !== d) : [...s.days, d] })}
                className={`aspect-square rounded-xl text-sm font-semibold ${on ? "bg-accent text-white" : "bg-surface text-muted"}`}
              >
                {WEEK_LABELS[d]}
              </button>
            );
          })}
        </div>
      )}

      {s.type === "monthdays" && (
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
            const on = s.days.includes(d);
            return (
              <button
                type="button"
                key={d}
                onClick={() => set("schedule", { ...s, days: on ? s.days.filter((x) => x !== d) : [...s.days, d] })}
                className={`aspect-square rounded-lg text-sm ${on ? "bg-accent font-semibold text-white" : "bg-surface text-muted"}`}
              >
                {d}
              </button>
            );
          })}
        </div>
      )}

      {(s.type === "per_week" || s.type === "per_month") && (
        <div className="space-y-2">
          <Field label={s.type === "per_week" ? "Veces por semana" : "Veces por mes"}>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={s.type === "per_week" ? 7 : 31}
              value={s.times}
              onChange={(e) => set("schedule", { ...s, times: Math.max(1, Number(e.target.value) || 1) })}
              className={inputCls}
            />
          </Field>
          <Toggle
            label={s.type === "per_week" ? "Mantener en la lista toda la semana" : "Mantener en la lista todo el mes"}
            hint="Si está apagado, se oculta al cumplir la meta del periodo"
            checked={!!s.keepInList}
            onChange={(v) => set("schedule", { ...s, keepInList: v })}
          />
        </div>
      )}

      {s.type === "interval" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cada">
              <input type="number" inputMode="numeric" min={1} value={s.every} onChange={(e) => set("schedule", { ...s, every: Math.max(1, Number(e.target.value) || 1) })} className={inputCls} />
            </Field>
            <Field label="Unidad">
              <select value={s.unit} onChange={(e) => set("schedule", { ...s, unit: e.target.value as "day" | "week" | "month" })} className={inputCls}>
                <option value="day">días</option>
                <option value="week">semanas</option>
                <option value="month">meses</option>
              </select>
            </Field>
          </div>
          <Toggle
            label="Contar desde la última vez que lo hice"
            hint="Si lo haces tarde, el siguiente se mueve"
            checked={!!s.fromLastCompletion}
            onChange={(v) => set("schedule", { ...s, fromLastCompletion: v })}
          />
        </div>
      )}

      <Field label="Recordatorios">
        <div className="space-y-2">
          {f.reminders.map((r, i) => (
            <div key={i} className="flex gap-2">
              <input type="time" value={r} onChange={(e) => set("reminders", f.reminders.map((x, j) => (j === i ? e.target.value : x)))} className={inputCls} />
              <button type="button" onClick={() => set("reminders", f.reminders.filter((_, j) => j !== i))} className="px-2 text-muted" aria-label="Quitar recordatorio">
                <Trash2 className="size-5" />
              </button>
            </div>
          ))}
          <Button type="button" variant="soft" className="w-full" onClick={() => set("reminders", [...f.reminders, "09:00"])}>
            <Plus className="mr-1 inline size-4" /> Agregar recordatorio
          </Button>
        </div>
      </Field>

      <Field label="Ícono">
        <div className="grid grid-cols-8 gap-1.5">
          {EMOJIS.map((e) => (
            <button type="button" key={e} onClick={() => set("icon", e)} className={`aspect-square rounded-lg text-xl ${f.icon === e ? "bg-accent/20 ring-2 ring-accent" : "bg-surface"}`}>
              {e}
            </button>
          ))}
        </div>
        <input placeholder="…o escribe cualquier emoji" maxLength={4} onChange={(e) => e.target.value && set("icon", e.target.value)} className={`${inputCls} mt-2`} />
      </Field>

      <Field label="Color">
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button type="button" key={c} aria-label={c} onClick={() => set("color", c)} className={`size-9 rounded-full ${f.color === c ? "ring-2 ring-text ring-offset-2 ring-offset-bg" : ""}`} style={{ background: c }} />
          ))}
        </div>
      </Field>

      {data && data.groups.length > 0 && (
        <Field label="Grupo">
          <select value={f.group_id ?? ""} onChange={(e) => set("group_id", e.target.value || null)} className={inputCls}>
            <option value="">Sin grupo</option>
            {data.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.icon} {g.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Fecha de inicio">
        <input type="date" value={f.start_date} onChange={(e) => set("start_date", e.target.value)} className={inputCls} />
      </Field>

      <Field label="Notas">
        <textarea rows={2} value={f.description ?? ""} onChange={(e) => set("description", e.target.value || null)} className={inputCls} placeholder="Por qué quiero este hábito..." />
      </Field>

      <div>
        <Toggle label="Excluir del progreso diario" checked={f.exclude_from_progress} onChange={(v) => set("exclude_from_progress", v)} />
        {habit && <Toggle label="Archivado" hint="Se oculta pero guarda su historial" checked={f.archived} onChange={(v) => set("archived", v)} />}
      </div>

      {err && <p className="text-sm text-danger">{err}</p>}
      <Button type="submit" className="w-full" disabled={save.isPending}>
        {save.isPending ? "Guardando..." : habit ? "Guardar cambios" : "Crear hábito"}
      </Button>
    </form>
  );
}
