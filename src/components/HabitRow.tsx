"use client";

import { Check, Flame, Pause, Play, Plus, SkipForward, X } from "lucide-react";
import Link from "next/link";
import { formatDuration, formatMinutes, useHabitActions, useHabitTimer } from "@/lib/actions";
import type { DateKey } from "@/lib/domain/dates";
import { dailyGoal, dayResult, describeSchedule, doneInPeriod, isPeriodSchedule } from "@/lib/domain/schedule";
import { dayFraction } from "@/lib/domain/stats";
import { streakLabel, type StreakInfo } from "@/lib/domain/streaks";
import type { Habit, LogIndex, RunningTimer } from "@/lib/domain/types";
import { Ring } from "./ui";

export function HabitRow({
  habit: h,
  logs,
  date,
  streak,
  showStreak,
}: {
  habit: Habit;
  logs: LogIndex;
  date: DateKey;
  streak: StreakInfo;
  showStreak: boolean;
}) {
  const actions = useHabitActions();
  const log = logs.get(date);
  const result = dayResult(h, log);
  const { timer, totalMinutes } = useHabitTimer(h, logs, date);
  const frac = timer && h.kind === "timer" ? Math.min(1, totalMinutes / dailyGoal(h)) : dayFraction(h, logs, date);
  const isDone = result === "done";

  let subtitle: string;
  if (h.goal_type === "quit") subtitle = result === "failed" ? "Recaída hoy" : "Evitando";
  else if (result === "skipped") subtitle = "Saltado";
  else if (result === "failed") subtitle = "Fallido";
  else if (h.kind === "count") subtitle = `${log?.value ?? 0} / ${h.goal}${h.unit ? ` ${h.unit}` : ""}`;
  else if (h.kind === "timer")
    subtitle = timer ? `${formatDuration(totalMinutes * 60)} / ${formatMinutes(h.goal)}` : `${formatMinutes(log?.value ?? 0)} / ${formatMinutes(h.goal)}`;
  else if (h.kind === "checklist") subtitle = `${log?.checked.length ?? 0} / ${h.checklist.length} tareas`;
  else subtitle = describeSchedule(h.schedule);

  if (isPeriodSchedule(h.schedule)) {
    subtitle += ` · ${doneInPeriod(h, logs, date)}/${h.schedule.times} ${h.schedule.type === "per_week" ? "esta semana" : "este mes"}`;
  }

  const ringColor = result === "failed" ? "var(--danger)" : h.color;

  return (
    <div className={`flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 transition ${isDone ? "opacity-70" : ""}`}>
      <Link href={`/habits/${h.id}?date=${date}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Ring value={h.goal_type === "quit" ? (result === "failed" ? 1 : 0) : frac} size={46} stroke={4} color={ringColor}>
          <span className="text-xl leading-none">{h.icon}</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[15px] font-semibold ${isDone ? "line-through decoration-2" : ""}`}>{h.name}</div>
          <div className="flex items-center gap-2 truncate text-xs text-muted">
            <span className="truncate">{subtitle}</span>
            {showStreak && streak.current > 0 && (
              <span className="flex shrink-0 items-center gap-0.5 font-semibold text-orange-500">
                <Flame className="size-3.5" />
                {streak.unit === "day" ? streak.current : streakLabel(streak.current, streak.unit)}
              </span>
            )}
          </div>
        </div>
      </Link>
      <QuickAction h={h} logs={logs} date={date} result={result} timer={timer} actions={actions} />
    </div>
  );
}

function QuickAction({
  h,
  logs,
  date,
  result,
  timer,
  actions,
}: {
  h: Habit;
  logs: LogIndex;
  date: DateKey;
  result: ReturnType<typeof dayResult>;
  timer: RunningTimer | undefined;
  actions: ReturnType<typeof useHabitActions>;
}) {
  const base = "flex size-11 shrink-0 items-center justify-center rounded-full transition active:scale-90";
  const timerRunning = !!timer;

  if (result === "skipped")
    return (
      <button aria-label="Quitar salto" onClick={() => actions.clear(h, date)} className={`${base} bg-surface-2 text-muted`}>
        <SkipForward className="size-5" />
      </button>
    );

  if (h.goal_type === "quit")
    return (
      <button
        aria-label={result === "failed" ? "Deshacer recaída" : "Marcar recaída"}
        onClick={() => actions.toggle(h, logs, date)}
        className={`${base} ${result === "failed" ? "bg-danger text-white" : "bg-surface-2 text-muted"}`}
      >
        <X className="size-5" />
      </button>
    );

  if (result === "failed")
    return (
      <button aria-label="Deshacer fallo" onClick={() => actions.clear(h, date)} className={`${base} bg-danger text-white`}>
        <X className="size-5" />
      </button>
    );

  if (h.kind === "timer" && result !== "done")
    return (
      <button
        aria-label={timerRunning ? "Pausar timer" : "Iniciar timer"}
        onClick={() => (timer ? actions.stopTimer(h, logs, date, timer) : actions.startTimer(h, logs, date))}
        className={`${base} text-white`}
        style={{ background: h.color }}
      >
        {timerRunning ? <Pause className="size-5" fill="currentColor" /> : <Play className="size-5 translate-x-px" fill="currentColor" />}
      </button>
    );

  if (h.kind === "count" && result !== "done")
    return (
      <button aria-label="Sumar 1" onClick={() => actions.add(h, logs, date, 1)} className={`${base} text-white`} style={{ background: h.color }}>
        <Plus className="size-5" strokeWidth={3} />
      </button>
    );

  if (h.kind === "checklist" && result !== "done")
    return (
      <Link href={`/habits/${h.id}?date=${date}`} aria-label="Abrir checklist" className={`${base} border-2 border-border`} />
    );

  return (
    <button
      aria-label={result === "done" ? "Desmarcar" : "Completar"}
      onClick={() => actions.toggle(h, logs, date)}
      className={`${base} ${result === "done" ? "text-white" : "border-2 border-border"}`}
      style={result === "done" ? { background: h.color } : undefined}
    >
      {result === "done" && <Check className="size-5" strokeWidth={3} />}
    </button>
  );
}
