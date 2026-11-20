import {
  addDays,
  addMonths,
  daysInMonth,
  diffDays,
  diffMonths,
  endOfMonth,
  parseKey,
  startOfMonth,
  startOfWeek,
  weekday,
  type DateKey,
} from "./dates";
import type { DayResult, Habit, HabitLog, LogIndex, Schedule, Vacation } from "./types";

export function isPeriodSchedule(s: Schedule): s is Extract<Schedule, { type: "per_week" | "per_month" }> {
  return s.type === "per_week" || s.type === "per_month";
}

export function indexLogs(logs: HabitLog[]): Map<string, LogIndex> {
  const out = new Map<string, LogIndex>();
  for (const l of logs) {
    let idx = out.get(l.habit_id);
    if (!idx) out.set(l.habit_id, (idx = new Map()));
    idx.set(l.date, l);
  }
  return out;
}

export function isOnVacation(date: DateKey, vacations: Vacation[]): boolean {
  return vacations.some((v) => v.start_date <= date && date <= v.end_date);
}

/** Effective goal for one day (checklist = number of items). */
export function dailyGoal(h: Habit): number {
  if (h.kind === "checklist") return Math.max(1, h.checklist.length);
  if (h.kind === "check") return 1;
  return Math.max(1, h.goal);
}

/** Outcome of a single day for a habit. */
export function dayResult(h: Habit, log: HabitLog | undefined): DayResult {
  if (log?.status === "skipped") return "skipped";
  if (log?.status === "failed") return "failed";
  if (h.goal_type === "quit") return "done"; // avoided unless marked failed
  if (!log) return "none";
  if (log.status === "done") return "done";
  if (log.value >= dailyGoal(h)) return "done";
  return log.value > 0 ? "partial" : "none";
}

/** Period (inclusive) containing `date` for period-based schedules. */
export function periodOf(s: Schedule, date: DateKey): { start: DateKey; end: DateKey } {
  if (s.type === "per_month") return { start: startOfMonth(date), end: endOfMonth(date) };
  const start = startOfWeek(date);
  return { start, end: addDays(start, 6) };
}

/** Number of done days inside the period that contains `date`. */
export function doneInPeriod(h: Habit, logs: LogIndex, date: DateKey): number {
  const { start, end } = periodOf(h.schedule, date);
  let n = 0;
  for (let k = start; k <= end; k = addDays(k, 1)) {
    if (dayResult(h, logs.get(k)) === "done") n++;
  }
  return n;
}

/**
 * For day-based schedules: is the habit due on `date`?
 * `lastDoneBefore` is only needed for interval schedules counted from the last completion.
 */
export function isDueOn(h: Habit, date: DateKey, lastDoneBefore?: DateKey | null): boolean {
  if (date < h.start_date) return false;
  const s = h.schedule;
  switch (s.type) {
    case "daily":
    case "per_week":
    case "per_month":
      return true;
    case "weekdays":
      return s.days.includes(weekday(date));
    case "monthdays": {
      const { y, m, d } = parseKey(date);
      const last = daysInMonth(y, m);
      return s.days.some((day) => day === d || (day > last && d === last));
    }
    case "interval": {
      const every = Math.max(1, s.every);
      if (s.fromLastCompletion) {
        if (!lastDoneBefore) return true;
        const next =
          s.unit === "day"
            ? addDays(lastDoneBefore, every)
            : s.unit === "week"
              ? addDays(lastDoneBefore, every * 7)
              : addMonths(lastDoneBefore, every);
        return date >= next;
      }
      if (s.unit === "day") return diffDays(h.start_date, date) % every === 0;
      if (s.unit === "week") return diffDays(h.start_date, date) % (every * 7) === 0;
      return parseKey(date).d === parseKey(h.start_date).d && diffMonths(h.start_date, date) % every === 0;
    }
  }
}

export function lastDoneBefore(h: Habit, logs: LogIndex, date: DateKey): DateKey | null {
  let best: DateKey | null = null;
  for (const [k, l] of logs) {
    if (k < date && (best === null || k > best) && dayResult(h, l) === "done") best = k;
  }
  return best;
}

/** Should the habit appear in the "today" list? */
export function showToday(h: Habit, logs: LogIndex, today: DateKey): boolean {
  if (h.archived || today < h.start_date) return false;
  const s = h.schedule;
  if (isPeriodSchedule(s)) {
    if (s.keepInList) return true;
    const doneToday = dayResult(h, logs.get(today)) === "done";
    return doneToday || doneInPeriod(h, logs, today) < s.times;
  }
  return isDueOn(h, today, lastDoneBefore(h, logs, today));
}

export function describeSchedule(s: Schedule): string {
  const names = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  switch (s.type) {
    case "daily":
      return "Todos los días";
    case "weekdays":
      return [...s.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => names[d]).join(", ");
    case "monthdays":
      return `Días ${[...s.days].sort((a, b) => a - b).join(", ")} del mes`;
    case "per_week":
      return `${s.times} ${s.times === 1 ? "vez" : "veces"} por semana`;
    case "per_month":
      return `${s.times} ${s.times === 1 ? "vez" : "veces"} por mes`;
    case "interval": {
      const u = { day: ["día", "días"], week: ["semana", "semanas"], month: ["mes", "meses"] }[s.unit];
      const base = s.every === 1 ? `Cada ${u[0]}` : `Cada ${s.every} ${u[1]}`;
      return s.fromLastCompletion ? `${base} desde la última vez` : base;
    }
  }
}
