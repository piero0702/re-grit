"use client";

import { ChevronDown, Palmtree, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAppData } from "@/lib/data";
import { addDays, parseKey, type DateKey } from "@/lib/domain/dates";
import { dayResult, isOnVacation, showToday } from "@/lib/domain/schedule";
import { dailyProgress } from "@/lib/domain/stats";
import { computeStreak } from "@/lib/domain/streaks";
import type { Habit } from "@/lib/domain/types";
import { HabitRow } from "./HabitRow";
import { Chip, Empty, Ring, Spinner } from "./ui";

const DAY_NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

type StatusFilter = "all" | "pending" | "done";

export function TodayScreen() {
  const { data, logsByHabit, today, isLoading, error } = useAppData();
  const [date, setDate] = useState<DateKey | null>(null);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [groupFilter, setGroupFilter] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);

  const day = date ?? today;
  const streaksOn = data?.profile?.streaks_enabled ?? true;

  const { visible, others } = useMemo(() => {
    const habits = (data?.habits ?? []).filter((h) => !h.archived);
    const q = query.trim().toLowerCase();
    const match = (h: Habit) => {
      if (q && !h.name.toLowerCase().includes(q)) return false;
      if (groupFilter && h.group_id !== groupFilter) return false;
      const r = dayResult(h, logsByHabit.get(h.id)?.get(day));
      if (status === "done" && r !== "done") return false;
      if (status === "pending" && (r === "done" || r === "skipped")) return false;
      return true;
    };
    const due = habits.filter((h) => showToday(h, logsByHabit.get(h.id) ?? new Map(), day));
    const notDue = habits.filter((h) => !due.includes(h) && day >= h.start_date);
    return { visible: due.filter(match), others: notDue.filter(match) };
  }, [data?.habits, logsByHabit, day, query, groupFilter, status]);

  if (isLoading)
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  if (error) return <Empty>Error cargando datos: {(error as Error).message}</Empty>;
  if (!data) return null;

  const progress = dailyProgress(data.habits.filter((h) => !h.archived), logsByHabit, day);
  const pct = progress.total ? progress.done / progress.total : 0;
  const onVacation = isOnVacation(day, data.vacations);
  const { y, m, d } = parseKey(day);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

  // group sections: groups in order, then ungrouped
  const sections = [
    ...data.groups.map((g) => ({ key: g.id, title: `${g.icon} ${g.name}`, items: visible.filter((h) => h.group_id === g.id) })),
    { key: "none", title: data.groups.length ? "Sin grupo" : "", items: visible.filter((h) => !h.group_id || !data.groups.some((g) => g.id === h.group_id)) },
  ].filter((s) => s.items.length);

  const row = (h: Habit) => {
    const logs = logsByHabit.get(h.id) ?? new Map();
    return (
      <HabitRow key={h.id} habit={h} logs={logs} date={day} showStreak={streaksOn} streak={computeStreak(h, logs, today, data.vacations)} />
    );
  };

  return (
    <div>
      <header className="mb-4 flex items-center gap-4">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted">
            {day === today ? "Hoy" : day === addDays(today, -1) ? "Ayer" : DAY_NAMES[wd]} · {d} {MONTHS[m - 1]}
          </p>
          <h1 className="text-3xl font-bold">{progress.total ? `${progress.done} de ${progress.total}` : "Hábitos"}</h1>
        </div>
        <button onClick={() => setSearching((s) => !s)} className="rounded-full bg-surface p-2.5 text-muted" aria-label="Buscar">
          {searching ? <X className="size-5" /> : <Search className="size-5" />}
        </button>
        <Ring value={pct} size={56} stroke={6}>
          <span className="text-xs font-bold">{Math.round(pct * 100)}%</span>
        </Ring>
      </header>

      <WeekStrip today={today} selected={day} onSelect={(k) => setDate(k === today ? null : k)} />

      {searching && (
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar hábito..."
          className="mb-3 w-full rounded-xl border border-border bg-surface px-4 py-2.5 outline-none focus:border-accent"
        />
      )}

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        <Chip active={status === "all"} onClick={() => setStatus("all")}>Todos</Chip>
        <Chip active={status === "pending"} onClick={() => setStatus("pending")}>Pendientes</Chip>
        <Chip active={status === "done"} onClick={() => setStatus("done")}>Hechos</Chip>
        {data.groups.map((g) => (
          <Chip key={g.id} active={groupFilter === g.id} color={g.color} onClick={() => setGroupFilter(groupFilter === g.id ? null : g.id)}>
            {g.icon} {g.name}
          </Chip>
        ))}
      </div>

      {onVacation && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">
          <Palmtree className="size-4" /> Estás de vacaciones: las rachas están pausadas.
        </div>
      )}

      {data.habits.length === 0 ? (
        <Empty>
          <p className="mb-4 text-4xl">🌱</p>
          <p className="mb-6">Aún no tienes hábitos.</p>
          <Link href="/habits/new" className="rounded-xl bg-accent px-5 py-3 font-semibold text-white">
            Crear mi primer hábito
          </Link>
        </Empty>
      ) : (
        <div className="space-y-5">
          {sections.map((s) => (
            <section key={s.key}>
              {s.title && <h2 className="mb-2 px-1 text-sm font-semibold text-muted">{s.title}</h2>}
              <div className="space-y-2">{s.items.map(row)}</div>
            </section>
          ))}
          {sections.length === 0 && <Empty>Nada por aquí 🎉</Empty>}

          {others.length > 0 && (
            <section>
              <button onClick={() => setShowOthers((v) => !v)} className="mb-2 flex items-center gap-1 px-1 text-sm font-semibold text-muted">
                No programados para este día ({others.length})
                <ChevronDown className={`size-4 transition ${showOthers ? "rotate-180" : ""}`} />
              </button>
              {showOthers && <div className="space-y-2 opacity-80">{others.map(row)}</div>}
            </section>
          )}
        </div>
      )}

      <Link
        href="/habits/new"
        aria-label="Nuevo hábito"
        className="fixed bottom-[calc(var(--screen-bottom)+6rem)] right-5 z-20 flex size-14 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/30 active:scale-95"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <Plus className="size-7" strokeWidth={2.5} />
      </Link>
    </div>
  );
}

function WeekStrip({ today, selected, onSelect }: { today: DateKey; selected: DateKey; onSelect: (k: DateKey) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <div className="mb-4 grid grid-cols-7 gap-1.5">
      {days.map((k) => {
        const { y, m, d } = parseKey(k);
        const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
        const active = k === selected;
        return (
          <button
            key={k}
            onClick={() => onSelect(k)}
            className={`flex flex-col items-center rounded-xl py-2 text-xs transition ${active ? "bg-accent text-white" : "bg-surface text-muted"}`}
          >
            <span>{DAY_NAMES[wd].slice(0, 2)}</span>
            <span className={`text-base font-bold ${active ? "" : "text-text"}`}>{d}</span>
          </button>
        );
      })}
    </div>
  );
}
