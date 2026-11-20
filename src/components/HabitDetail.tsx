"use client";

import { Check, Flame, Minus, Pause, Pencil, Play, Plus, RotateCcw, SkipForward, Trash2, Trophy, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { formatDuration, formatMinutes, useHabitActions, useHabitTimer, useWakeLock } from "@/lib/actions";
import { useAppData, useDeleteHabit } from "@/lib/data";
import { addDays, parseKey, startOfWeek, type DateKey } from "@/lib/domain/dates";
import { dailyGoal, dayResult, describeSchedule, isOnVacation } from "@/lib/domain/schedule";
import { habitStats, weeklySeries } from "@/lib/domain/stats";
import { ACHIEVEMENTS, computeStreak, streakLabel } from "@/lib/domain/streaks";
import type { DayResult, Habit, LogIndex } from "@/lib/domain/types";
import { Button, Card, Empty, Header, Ring, Spinner, inputCls } from "./ui";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function HabitDetail() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const { data, logsByHabit, today, isLoading } = useAppData();
  const del = useDeleteHabit();
  const qDate = search.get("date");
  // remember the picked day only for the ?date it was picked under (page state survives navigation)
  const [picked, setPicked] = useState<{ q: string | null; d: DateKey } | null>(null);

  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  const h = data?.habits.find((x) => x.id === id);
  if (!data || !h) return <Empty>Hábito no encontrado</Empty>;

  const logs = logsByHabit.get(h.id) ?? new Map();
  const date = picked && picked.q === qDate ? picked.d : (qDate ?? today);
  const streak = computeStreak(h, logs, today, data.vacations);
  const stats = habitStats(h, logs, today, data.vacations, 30);
  const series = weeklySeries(h, logs, today, 12);
  const group = data.groups.find((g) => g.id === h.group_id);
  const isTimeLike = h.kind === "count" || h.kind === "timer";

  return (
    <div className="space-y-4 pb-8">
      <Header
        title=""
        back
        right={
          <Link href={`/habits/${h.id}/edit`} className="rounded-full bg-surface p-2.5 text-accent" aria-label="Editar">
            <Pencil className="size-5" />
          </Link>
        }
      />

      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl text-4xl" style={{ background: `${h.color}26` }}>
          {h.icon}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{h.name}</h1>
          <p className="text-sm text-muted">
            {h.goal_type === "quit" ? "Dejar · " : ""}
            {describeSchedule(h.schedule)}
            {group ? ` · ${group.icon} ${group.name}` : ""}
          </p>
        </div>
      </div>
      {h.description && <p className="text-sm text-muted">{h.description}</p>}

      <DayLogger h={h} logs={logs} date={date} today={today} onVacation={isOnVacation(date, data.vacations)} />

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Racha actual" value={streakLabel(streak.current, streak.unit)} icon={<Flame className="size-4 text-orange-500" />} />
        <Stat label="Mejor racha" value={streakLabel(streak.best, streak.unit)} icon={<Trophy className="size-4 text-yellow-500" />} />
        <Stat label="Cumplimiento 30 días" value={stats.completionRate === null ? "—" : `${Math.round(stats.completionRate * 100)}%`} />
        <Stat label="Veces completado" value={String(stats.totalDone)} />
        {isTimeLike && (
          <>
            <Stat label="Total" value={h.kind === "timer" ? formatMinutes(stats.totalValue) : `${round(stats.totalValue)} ${h.unit ?? ""}`} />
            <Stat
              label="Promedio por día"
              value={stats.averageValue === null ? "—" : h.kind === "timer" ? formatMinutes(stats.averageValue) : `${round(stats.averageValue)} ${h.unit ?? ""}`}
            />
          </>
        )}
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-muted">Historial · toca un día para editarlo</h2>
        <Heatmap h={h} logs={logs} today={today} selected={date} onSelect={(d) => setPicked({ q: qDate, d })} />
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-muted">{isTimeLike ? `Total por semana${h.unit ? ` (${h.unit})` : h.kind === "timer" ? " (min)" : ""}` : "Días completados por semana"}</h2>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series.map((s) => ({ ...s, label: `${parseKey(s.week).d} ${MONTHS[parseKey(s.week).m - 1]}`, value: round(s.value) }))}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} interval={2} />
              <Tooltip cursor={{ fill: "var(--surface-2)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)" }} />
              <Bar dataKey="value" name="Total" fill={h.color} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-muted">Logros</h2>
        <div className="grid grid-cols-5 gap-2">
          {ACHIEVEMENTS.map((n) => {
            const on = streak.best >= n;
            return (
              <div key={n} className={`flex flex-col items-center rounded-xl py-2 ${on ? "bg-yellow-500/15" : "bg-surface-2 opacity-40"}`}>
                <span className="text-xl">{on ? "🏆" : "🔒"}</span>
                <span className="text-[11px] font-semibold">{n}{streak.unit === "day" ? "d" : streak.unit === "week" ? "s" : "m"}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Button
        variant="danger"
        className="w-full"
        onClick={() => {
          if (confirm(`¿Eliminar "${h.name}" y todo su historial?`)) {
            del.mutate(h.id);
            router.replace("/");
          }
        }}
      >
        <Trash2 className="mr-1 inline size-4" /> Eliminar hábito
      </Button>
    </div>
  );
}

const round = (n: number) => Math.round(n * 10) / 10;

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <Card className="p-3">
      <div className="flex items-center gap-1 text-xs text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </Card>
  );
}

function DayLogger({ h, logs, date, today, onVacation }: { h: Habit; logs: LogIndex; date: DateKey; today: DateKey; onVacation: boolean }) {
  const a = useHabitActions();
  const log = logs.get(date);
  const r = dayResult(h, log);
  const { timer, totalMinutes } = useHabitTimer(h, logs, date);
  useWakeLock(!!timer);
  const [note, setNote] = useState(log?.note ?? "");
  const { d, m } = parseKey(date);
  const goal = dailyGoal(h);
  const value = log?.value ?? 0;
  const isToday = date === today;

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{isToday ? "Hoy" : `${d} ${MONTHS[m - 1]}`}</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge(r)}`}>{label(r, h)}</span>
      </div>
      {onVacation && <p className="mb-3 text-xs text-success">🌴 Día de vacaciones</p>}

      {h.kind === "count" && (
        <div className="mb-4 flex items-center justify-center gap-4">
          <button onClick={() => a.add(h, logs, date, -1)} className="flex size-12 items-center justify-center rounded-full bg-surface-2" aria-label="Restar">
            <Minus className="size-5" />
          </button>
          <Ring value={value / goal} size={96} stroke={8} color={h.color}>
            <div className="text-center">
              <div className="text-2xl font-bold">{round(value)}</div>
              <div className="text-[11px] text-muted">/ {h.goal} {h.unit}</div>
            </div>
          </Ring>
          <button onClick={() => a.add(h, logs, date, 1)} className="flex size-12 items-center justify-center rounded-full text-white" style={{ background: h.color }} aria-label="Sumar">
            <Plus className="size-5" />
          </button>
        </div>
      )}
      {h.kind === "count" && (
        <input
          type="number"
          inputMode="decimal"
          placeholder="Escribir cantidad exacta"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              a.setValue(h, date, Number((e.target as HTMLInputElement).value));
              (e.target as HTMLInputElement).value = "";
            }
          }}
          className={`${inputCls} mb-3`}
        />
      )}

      {h.kind === "timer" && (
        <div className="mb-4 flex flex-col items-center gap-3">
          <Ring value={(timer ? totalMinutes : value) / goal} size={140} stroke={10} color={h.color}>
            <div className="text-center">
              <div className="text-2xl font-bold tabular-nums">{formatDuration((timer ? totalMinutes : value) * 60)}</div>
              <div className="text-[11px] text-muted">meta {formatMinutes(goal)}</div>
            </div>
          </Ring>
          {isToday && (
            <Button
              onClick={() => (timer ? a.stopTimer(h, logs, date, timer) : a.startTimer(h, logs, date))}
              style={{ background: h.color }}
              className="w-40 text-white"
            >
              {timer ? <><Pause className="mr-1 inline size-4" /> Pausar</> : <><Play className="mr-1 inline size-4" /> Iniciar</>}
            </Button>
          )}
          <input
            type="number"
            inputMode="numeric"
            placeholder="Minutos (ajuste manual)"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                a.setValue(h, date, Number((e.target as HTMLInputElement).value));
                (e.target as HTMLInputElement).value = "";
              }
            }}
            className={inputCls}
          />
        </div>
      )}

      {h.kind === "checklist" && (
        <div className="mb-4 space-y-1.5">
          {h.checklist.map((item, i) => {
            const on = log?.checked.includes(i);
            return (
              <button key={i} onClick={() => a.toggleItem(h, logs, date, i)} className="flex w-full items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5 text-left">
                <span className={`flex size-6 items-center justify-center rounded-md border-2 ${on ? "border-transparent text-white" : "border-border"}`} style={on ? { background: h.color } : undefined}>
                  {on && <Check className="size-4" strokeWidth={3} />}
                </span>
                <span className={on ? "text-muted line-through" : ""}>{item}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {h.goal_type === "quit" ? (
          <ActionBtn onClick={() => a.fail(h, date)} icon={<X />} text="Recaída" tone="danger" />
        ) : (
          <ActionBtn onClick={() => a.complete(h, date)} icon={<Check />} text="Hecho" tone="success" />
        )}
        {h.goal_type === "build" && <ActionBtn onClick={() => a.fail(h, date)} icon={<X />} text="Fallido" tone="danger" />}
        <ActionBtn onClick={() => a.skip(h, date)} icon={<SkipForward />} text="Saltar" />
        <ActionBtn onClick={() => a.clear(h, date)} icon={<RotateCcw />} text="Limpiar" />
      </div>

      <textarea
        key={date}
        rows={2}
        defaultValue={log?.note ?? ""}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== (log?.note ?? "") && a.note(h, date, note)}
        placeholder="Nota del día..."
        className={`${inputCls} mt-3 text-sm`}
      />
    </Card>
  );
}

function ActionBtn({ onClick, icon, text, tone }: { onClick: () => void; icon: React.ReactNode; text: string; tone?: "success" | "danger" }) {
  const color = tone === "success" ? "text-success" : tone === "danger" ? "text-danger" : "text-muted";
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 rounded-xl bg-surface-2 py-2.5 text-xs font-medium ${color} active:scale-95 [&_svg]:size-5`}>
      {icon}
      {text}
    </button>
  );
}

function badge(r: DayResult) {
  return { done: "bg-success/15 text-success", failed: "bg-danger/15 text-danger", skipped: "bg-surface-2 text-muted", partial: "bg-accent/15 text-accent", none: "bg-surface-2 text-muted" }[r];
}
function label(r: DayResult, h: Habit) {
  if (h.goal_type === "quit") return r === "failed" ? "Recaída" : "Limpio";
  return { done: "Completado", failed: "Fallido", skipped: "Saltado", partial: "En progreso", none: "Pendiente" }[r];
}

/** GitHub-style heatmap of the last 18 weeks. */
function Heatmap({ h, logs, today, selected, onSelect }: { h: Habit; logs: LogIndex; today: DateKey; selected: DateKey; onSelect: (k: DateKey) => void }) {
  const weeks = 18;
  const start = addDays(startOfWeek(today), -7 * (weeks - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  return (
    <div className="flex gap-[3px]">
      {cols.map((col, i) => (
        <div key={i} className="flex flex-1 flex-col gap-[3px]">
          {col.map((k) => {
            if (k > today) return <div key={k} className="aspect-square" />;
            const r = k < h.start_date ? "none" : dayResult(h, logs.get(k));
            const l = logs.get(k);
            const frac = r === "done" ? 1 : l ? Math.min(1, l.value / dailyGoal(h)) : 0;
            const bg =
              r === "failed" ? "var(--danger)" : r === "skipped" ? "var(--muted)" : frac > 0 ? h.color : "var(--surface-2)";
            return (
              <button
                key={k}
                onClick={() => onSelect(k)}
                aria-label={k}
                className={`aspect-square rounded-[3px] ${k === selected ? "ring-2 ring-text" : ""}`}
                style={{ background: bg, opacity: r === "skipped" ? 0.4 : frac > 0 && frac < 1 ? 0.35 + frac * 0.5 : 1 }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
