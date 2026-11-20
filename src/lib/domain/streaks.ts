import { addDays, maxKey, minKey, type DateKey } from "./dates";
import { dayResult, isDueOn, isOnVacation, isPeriodSchedule, periodOf } from "./schedule";
import type { Habit, LogIndex, Vacation } from "./types";

export type StreakUnit = "day" | "week" | "month";

export interface StreakInfo {
  current: number;
  best: number;
  unit: StreakUnit;
}

/** Hard cap so a very old start date can't freeze the UI. */
const MAX_DAYS = 3 * 366;

export function computeStreak(h: Habit, logs: LogIndex, today: DateKey, vacations: Vacation[]): StreakInfo {
  const s = h.schedule;
  const from = maxKey(h.start_date, addDays(today, -MAX_DAYS));
  if (from > today) return { current: 0, best: 0, unit: s.type === "per_month" ? "month" : s.type === "per_week" ? "week" : "day" };

  if (isPeriodSchedule(s)) {
    const unit: StreakUnit = s.type === "per_week" ? "week" : "month";
    let cur = 0;
    let best = 0;
    let p = periodOf(s, from);
    while (p.start <= today) {
      const isCurrent = p.end >= today;
      let done = 0;
      let available = 0;
      const last = minKey(p.end, today);
      for (let k = maxKey(p.start, h.start_date); k <= p.end; k = addDays(k, 1)) {
        const r = dayResult(h, logs.get(k));
        if (isOnVacation(k, vacations) || r === "skipped") continue;
        available++;
        if (k <= last && r === "done") done++;
      }
      const required = Math.min(s.times, available);
      if (required > 0) {
        if (done >= required) {
          cur++;
          best = Math.max(best, cur);
        } else if (!isCurrent) {
          cur = 0;
        }
      }
      p = periodOf(s, addDays(p.end, 1));
    }
    return { current: cur, best, unit };
  }

  let cur = 0;
  let best = 0;
  let lastDone: DateKey | null = null;
  for (let k = from; k <= today; k = addDays(k, 1)) {
    const r = dayResult(h, logs.get(k));
    const due = isDueOn(h, k, lastDone);
    if (r === "done") lastDone = k;
    if (!due || isOnVacation(k, vacations) || r === "skipped") continue;
    if (r === "done") {
      cur++;
      best = Math.max(best, cur);
    } else if (k !== today) {
      cur = 0; // today still pending doesn't break the streak
    } else if (r === "failed") {
      cur = 0;
    }
  }
  return { current: cur, best, unit: "day" };
}

export const ACHIEVEMENTS = [3, 7, 14, 21, 30, 60, 100, 180, 365] as const;

export function unlockedAchievements(best: number): number[] {
  return ACHIEVEMENTS.filter((n) => best >= n);
}

export function streakLabel(n: number, unit: StreakUnit): string {
  const words = { day: ["día", "días"], week: ["semana", "semanas"], month: ["mes", "meses"] }[unit];
  return `${n} ${n === 1 ? words[0] : words[1]}`;
}
