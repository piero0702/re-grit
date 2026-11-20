import type { DateKey } from "./dates";

export type Schedule =
  | { type: "daily" }
  | { type: "weekdays"; days: number[] } // 0 = Sunday ... 6 = Saturday
  | { type: "monthdays"; days: number[] } // 1..31 (31 also matches the last day of short months)
  | { type: "per_week"; times: number; keepInList?: boolean }
  | { type: "per_month"; times: number; keepInList?: boolean }
  | {
      type: "interval";
      every: number;
      unit: "day" | "week" | "month";
      fromLastCompletion?: boolean;
    };

/** check = yes/no · count = quantity with goal · timer = minutes · checklist = sub-items */
export type HabitKind = "check" | "count" | "timer" | "checklist";
/** build = good habit to do · quit = bad habit to avoid (done unless marked failed) */
export type HabitGoalType = "build" | "quit";

export interface Habit {
  id: string;
  group_id: string | null;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  kind: HabitKind;
  goal_type: HabitGoalType;
  goal: number;
  unit: string | null;
  schedule: Schedule;
  start_date: DateKey;
  reminders: string[]; // "HH:MM"
  checklist: string[]; // labels, only for kind = checklist
  exclude_from_progress: boolean;
  archived: boolean;
  sort: number;
  created_at?: string;
}

export type LogStatus = "progress" | "done" | "failed" | "skipped";

export interface HabitLog {
  id?: string;
  habit_id: string;
  date: DateKey;
  value: number;
  status: LogStatus;
  checked: number[]; // checklist item indexes
  note?: string | null;
}

export interface Group {
  id: string;
  name: string;
  icon: string;
  color: string;
  sort: number;
  notifications_enabled: boolean;
}

export interface Vacation {
  id: string;
  start_date: DateKey;
  end_date: DateKey;
}

export interface RunningTimer {
  habit_id: string;
  started_at: string; // ISO
  notify_at: string | null;
}

export type DayResult = "done" | "partial" | "failed" | "skipped" | "none";

/** logs indexed by date for one habit */
export type LogIndex = Map<DateKey, HabitLog>;
