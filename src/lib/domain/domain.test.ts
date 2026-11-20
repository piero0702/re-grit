import { describe, expect, it } from "vitest";
import { addDays, addMonths, startOfWeek, weekday } from "./dates";
import { dayResult, describeSchedule, indexLogs, isDueOn, showToday } from "./schedule";
import { computeStreak } from "./streaks";
import { dailyProgress, habitStats } from "./stats";
import type { Habit, HabitLog, Schedule } from "./types";

const habit = (schedule: Schedule, extra: Partial<Habit> = {}): Habit => ({
  id: "h1",
  group_id: null,
  name: "Test",
  description: null,
  icon: "✅",
  color: "#22c55e",
  kind: "check",
  goal_type: "build",
  goal: 1,
  unit: null,
  schedule,
  start_date: "2026-01-01",
  reminders: [],
  checklist: [],
  exclude_from_progress: false,
  archived: false,
  sort: 0,
  ...extra,
});

const done = (date: string, extra: Partial<HabitLog> = {}): HabitLog => ({
  habit_id: "h1",
  date,
  value: 1,
  status: "done",
  checked: [],
  ...extra,
});

const idx = (logs: HabitLog[]) => indexLogs(logs).get("h1") ?? new Map();

describe("dates", () => {
  it("handles month ends and weeks", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(weekday("2026-11-19")).toBe(4); // Thursday
    expect(startOfWeek("2026-11-22")).toBe("2026-11-16"); // Sunday -> Monday
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("schedule", () => {
  it("weekdays and monthdays", () => {
    const h = habit({ type: "weekdays", days: [1, 3, 5] });
    expect(isDueOn(h, "2026-11-16")).toBe(true); // Mon
    expect(isDueOn(h, "2026-11-17")).toBe(false); // Tue
    const m = habit({ type: "monthdays", days: [31] });
    expect(isDueOn(m, "2026-02-28")).toBe(true); // last day of short month
  });

  it("interval from start and from last completion", () => {
    const h = habit({ type: "interval", every: 3, unit: "day" });
    expect(isDueOn(h, "2026-01-04")).toBe(true);
    expect(isDueOn(h, "2026-01-05")).toBe(false);
    const f = habit({ type: "interval", every: 3, unit: "day", fromLastCompletion: true });
    expect(isDueOn(f, "2026-01-03", "2026-01-02")).toBe(false);
    expect(isDueOn(f, "2026-01-05", "2026-01-02")).toBe(true);
  });

  it("quit habits are done unless failed", () => {
    const q = habit({ type: "daily" }, { goal_type: "quit" });
    expect(dayResult(q, undefined)).toBe("done");
    expect(dayResult(q, done("2026-01-01", { status: "failed" }))).toBe("failed");
  });

  it("per week habit disappears once target is met", () => {
    const h = habit({ type: "per_week", times: 2 });
    const logs = idx([done("2026-11-16"), done("2026-11-17")]);
    expect(showToday(h, logs, "2026-11-18")).toBe(false);
    expect(showToday({ ...h, schedule: { type: "per_week", times: 2, keepInList: true } }, logs, "2026-11-18")).toBe(true);
  });

  it("describes schedules in Spanish", () => {
    expect(describeSchedule({ type: "per_week", times: 3 })).toBe("3 veces por semana");
  });
});

describe("streaks", () => {
  it("daily streak, today pending does not break", () => {
    const h = habit({ type: "daily" });
    const logs = idx([done("2026-01-01"), done("2026-01-02"), done("2026-01-03")]);
    expect(computeStreak(h, logs, "2026-01-04", [])).toMatchObject({ current: 3, best: 3 });
    expect(computeStreak(h, logs, "2026-01-05", [])).toMatchObject({ current: 0, best: 3 });
  });

  it("skips and vacations don't break streaks", () => {
    const h = habit({ type: "daily" });
    const logs = idx([done("2026-01-01"), done("2026-01-02", { status: "skipped", value: 0 }), done("2026-01-05")]);
    const vac = [{ id: "v", start_date: "2026-01-03", end_date: "2026-01-04" }];
    expect(computeStreak(h, logs, "2026-01-05", vac).current).toBe(2);
  });

  it("weekday schedule ignores non-due days", () => {
    const h = habit({ type: "weekdays", days: [1] }, { start_date: "2026-11-02" }); // Mondays
    const logs = idx([done("2026-11-02"), done("2026-11-09"), done("2026-11-16")]);
    expect(computeStreak(h, logs, "2026-11-20", []).current).toBe(3);
  });

  it("per week streak counts weeks, current week pending", () => {
    const h = habit({ type: "per_week", times: 2 }, { start_date: "2026-11-02" });
    const logs = idx([done("2026-11-02"), done("2026-11-04"), done("2026-11-10"), done("2026-11-12"), done("2026-11-16")]);
    expect(computeStreak(h, logs, "2026-11-18", [])).toMatchObject({ current: 2, unit: "week" });
  });
});

describe("stats", () => {
  it("completion rate and daily progress", () => {
    const h = habit({ type: "daily" }, { start_date: "2026-11-15" });
    const logs = idx([done("2026-11-15"), done("2026-11-16"), done("2026-11-18")]);
    const s = habitStats(h, logs, "2026-11-19", []);
    expect(s.dueCount).toBe(4); // 15..18, today pending excluded
    expect(s.doneCount).toBe(3);
    const p = dailyProgress([h], indexLogs([...logs.values()]), "2026-11-19");
    expect(p).toEqual({ done: 0, total: 1 });
  });
});
