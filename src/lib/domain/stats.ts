import { addDays, maxKey, startOfWeek, type DateKey } from "./dates";
import {
  dailyGoal,
  dayResult,
  doneInPeriod,
  isDueOn,
  isOnVacation,
  isPeriodSchedule,
  periodOf,
  showToday,
} from "./schedule";
import type { DayResult, Habit, LogIndex, Vacation } from "./types";

export interface HabitStats {
  completionRate: number | null; // 0..1 over the window, null if nothing was due
  dueCount: number;
  doneCount: number;
  totalDone: number; // all-time done days
  totalValue: number; // all-time sum of values (count/timer)
  averageValue: number | null; // avg value per counted day in window (skips & vacations ignored)
}

/** Completion stats over the last `windowDays` days. */
export function habitStats(
  h: Habit,
  logs: LogIndex,
  today: DateKey,
  vacations: Vacation[],
  windowDays = 30,
): HabitStats {
  let totalDone = 0;
  let totalValue = 0;
  for (const l of logs.values()) {
    if (dayResult(h, l) === "done") totalDone++;
    totalValue += l.value || 0;
  }

  const from = maxKey(h.start_date, addDays(today, -(windowDays - 1)));
  let due = 0;
  let done = 0;
  let valueSum = 0;
  let valueDays = 0;

  if (isPeriodSchedule(h.schedule)) {
    const s = h.schedule;
    for (let p = periodOf(s, from); p.start <= today; p = periodOf(s, addDays(p.end, 1))) {
      const isCurrent = p.end >= today;
      const d = Math.min(s.times, doneInPeriod(h, logs, p.start));
      if (isCurrent && d < s.times) {
        done += d;
        due += d; // only count what's achieved so far in the running period
      } else {
        done += d;
        due += s.times;
      }
    }
  }

  let lastDone: DateKey | null = null;
  // start earlier than the window so "from last completion" intervals know their last completion
  for (let k = maxKey(h.start_date, addDays(from, -400)); k <= today; k = addDays(k, 1)) {
    const log = logs.get(k);
    const r = dayResult(h, log);
    const dueToday = isDueOn(h, k, lastDone);
    if (r === "done") lastDone = k;
    if (k < from) continue;
    if (isOnVacation(k, vacations) || r === "skipped") continue;
    if (!isPeriodSchedule(h.schedule) && dueToday) {
      if (k === today && r !== "done" && r !== "failed") continue;
      due++;
      if (r === "done") done++;
    }
    if (log && log.value > 0) {
      valueSum += log.value;
      valueDays++;
    }
  }

  return {
    completionRate: due > 0 ? done / due : null,
    dueCount: due,
    doneCount: done,
    totalDone,
    totalValue,
    averageValue: valueDays > 0 ? valueSum / valueDays : null,
  };
}

/** Last `n` days (oldest first) with each day's result. */
export function recentDays(h: Habit, logs: LogIndex, today: DateKey, n: number): { date: DateKey; result: DayResult; value: number }[] {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = addDays(today, -i);
    const l = logs.get(k);
    out.push({ date: k, result: k < h.start_date ? ("none" as DayResult) : dayResult(h, l), value: l?.value ?? 0 });
  }
  return out;
}

/** Weekly totals for the last `weeks` weeks (done days, or summed value for count/timer). */
export function weeklySeries(h: Habit, logs: LogIndex, today: DateKey, weeks = 12): { week: DateKey; value: number }[] {
  const out = [];
  const thisWeek = startOfWeek(today);
  for (let i = weeks - 1; i >= 0; i--) {
    const ws = addDays(thisWeek, -7 * i);
    let v = 0;
    for (let k = ws; k <= addDays(ws, 6); k = addDays(k, 1)) {
      const l = logs.get(k);
      if (h.kind === "count" || h.kind === "timer") v += l?.value ?? 0;
      else if (dayResult(h, l) === "done") v++;
    }
    out.push({ week: ws, value: v });
  }
  return out;
}

/** Today's overall progress (0..1) across visible habits not excluded from progress. */
export function dailyProgress(habits: Habit[], logsByHabit: Map<string, LogIndex>, today: DateKey): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const h of habits) {
    if (h.exclude_from_progress) continue;
    const logs = logsByHabit.get(h.id) ?? new Map();
    if (!showToday(h, logs, today)) continue;
    const r = dayResult(h, logs.get(today));
    if (r === "skipped") continue;
    total++;
    if (r === "done") done++;
  }
  return { done, total };
}

/** Fractional progress for one day, for rings/bars. */
export function dayFraction(h: Habit, logs: LogIndex, date: DateKey): number {
  const l = logs.get(date);
  const r = dayResult(h, l);
  if (r === "done") return 1;
  if (!l) return 0;
  return Math.min(1, l.value / dailyGoal(h));
}
