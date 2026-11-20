"use client";

import { useEffect, useRef, useState } from "react";
import { useAppData, useClearLog, useSetLog, useStartTimer, useStopTimer } from "./data";
import type { DateKey } from "./domain/dates";
import { dailyGoal, dayResult } from "./domain/schedule";
import type { Habit, LogIndex, RunningTimer } from "./domain/types";

const round1 = (n: number) => Math.round(n * 10) / 10;

export function useHabitActions() {
  const setLog = useSetLog();
  const clearLog = useClearLog();
  const startTimer = useStartTimer();
  const stopTimer = useStopTimer();

  const statusFor = (h: Habit, value: number) => (value >= dailyGoal(h) ? "done" : "progress") as "done" | "progress";

  return {
    /** Main tap action for yes/no habits (and quit habits: toggles "failed"). */
    toggle(h: Habit, logs: LogIndex, date: DateKey) {
      const r = dayResult(h, logs.get(date));
      if (h.goal_type === "quit") {
        if (r === "failed") clearLog.mutate({ habit_id: h.id, date });
        else setLog.mutate({ habit_id: h.id, date, status: "failed", value: 1 });
        return;
      }
      if (r === "done" || r === "failed" || r === "skipped") clearLog.mutate({ habit_id: h.id, date });
      else setLog.mutate({ habit_id: h.id, date, status: "done", value: dailyGoal(h), checked: h.checklist.map((_, i) => i) });
    },
    add(h: Habit, logs: LogIndex, date: DateKey, delta: number) {
      const cur = logs.get(date)?.value ?? 0;
      const value = Math.max(0, round1(cur + delta));
      setLog.mutate({ habit_id: h.id, date, value, status: statusFor(h, value) });
    },
    setValue(h: Habit, date: DateKey, value: number) {
      const v = Math.max(0, round1(value));
      setLog.mutate({ habit_id: h.id, date, value: v, status: statusFor(h, v) });
    },
    toggleItem(h: Habit, logs: LogIndex, date: DateKey, i: number) {
      const cur = logs.get(date)?.checked ?? [];
      const checked = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i];
      setLog.mutate({ habit_id: h.id, date, checked, value: checked.length, status: statusFor(h, checked.length) });
    },
    complete(h: Habit, date: DateKey) {
      setLog.mutate({ habit_id: h.id, date, status: "done", value: dailyGoal(h), checked: h.checklist.map((_, i) => i) });
    },
    fail(h: Habit, date: DateKey) {
      setLog.mutate({ habit_id: h.id, date, status: "failed" });
    },
    skip(h: Habit, date: DateKey) {
      setLog.mutate({ habit_id: h.id, date, status: "skipped" });
    },
    clear(h: Habit, date: DateKey) {
      clearLog.mutate({ habit_id: h.id, date });
    },
    note(h: Habit, date: DateKey, note: string) {
      setLog.mutate({ habit_id: h.id, date, note });
    },
    startTimer(h: Habit, logs: LogIndex, date: DateKey) {
      const done = logs.get(date)?.value ?? 0;
      startTimer.mutate({ habit_id: h.id, remainingMinutes: Math.max(0, dailyGoal(h) - done) || null });
    },
    /** Stop the timer and add elapsed minutes to today's value. */
    stopTimer(h: Habit, logs: LogIndex, date: DateKey, timer: RunningTimer) {
      const minutes = (Date.now() - new Date(timer.started_at).getTime()) / 60_000;
      const value = round1((logs.get(date)?.value ?? 0) + minutes);
      stopTimer.mutate(h.id);
      setLog.mutate({ habit_id: h.id, date, value, status: statusFor(h, value) });
    },
  };
}

/** Live elapsed seconds for a running timer (ticks every second). */
export function useElapsed(timer: RunningTimer | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer]);
  return timer ? Math.max(0, Math.floor((now - new Date(timer.started_at).getTime()) / 1000)) : 0;
}

/** Running timer for a habit + auto-stop when the daily goal is reached. */
export function useHabitTimer(h: Habit, logs: LogIndex, date: DateKey) {
  const { data } = useAppData();
  const actions = useHabitActions();
  const timer = data?.timers.find((t) => t.habit_id === h.id);
  const elapsed = useElapsed(timer);
  const base = logs.get(date)?.value ?? 0;
  const totalMinutes = base + elapsed / 60;
  const stoppedRef = useRef(false);

  useEffect(() => {
    if (!timer) {
      stoppedRef.current = false;
      return;
    }
    if (!stoppedRef.current && h.kind === "timer" && totalMinutes >= dailyGoal(h) && base < dailyGoal(h)) {
      stoppedRef.current = true;
      actions.stopTimer(h, logs, date, timer);
    }
  }, [timer, totalMinutes, base, h, logs, date, actions]);

  return { timer, elapsed, totalMinutes };
}

/** Keep the screen awake while `active` (Screen Wake Lock API, iOS 16.4+). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
      lock?.release().catch(() => {});
    };
  }, [active]);
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  return h ? `${h}:${mm}:${String(sec).padStart(2, "0")}` : `${mm}:${String(sec).padStart(2, "0")}`;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}
