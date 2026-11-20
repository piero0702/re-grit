"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { addDays, todayKey, type DateKey } from "./domain/dates";
import { indexLogs } from "./domain/schedule";
import type { Group, Habit, HabitLog, LogIndex, RunningTimer, Vacation } from "./domain/types";
import { supabase } from "./supabase";

export interface Profile {
  id: string;
  timezone: string;
  streaks_enabled: boolean;
}

export interface AppData {
  habits: Habit[];
  groups: Group[];
  logs: HabitLog[];
  vacations: Vacation[];
  timers: RunningTimer[];
  profile: Profile | null;
}

const KEY = ["app"];
const LOG_HISTORY_DAYS = 800;

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

async function fetchAll(): Promise<AppData> {
  const sb = supabase();
  const since = addDays(todayKey(), -LOG_HISTORY_DAYS);
  const [habits, groups, logs, vacations, timers, profile] = await Promise.all([
    sb.from("habits").select("*").order("sort").order("created_at"),
    sb.from("groups").select("*").order("sort").order("created_at"),
    sb.from("habit_logs").select("id,habit_id,date,value,status,checked,note").gte("date", since).limit(20000),
    sb.from("vacations").select("*").order("start_date"),
    sb.from("timers").select("habit_id,started_at,notify_at"),
    sb.from("profiles").select("*").maybeSingle(),
  ]);
  return {
    habits: check(habits).map((h: Habit) => ({ ...h, goal: Number(h.goal) })),
    groups: check(groups),
    logs: check(logs).map((l: HabitLog) => ({ ...l, value: Number(l.value) })),
    vacations: check(vacations),
    timers: check(timers),
    profile: check(profile),
  };
}

export function useAppData() {
  const q = useQuery({ queryKey: KEY, queryFn: fetchAll, staleTime: 30_000, refetchOnWindowFocus: true });
  const logsByHabit = useMemo(() => indexLogs(q.data?.logs ?? []), [q.data?.logs]);
  const today = todayKey(q.data?.profile?.timezone);
  return { ...q, logsByHabit, today };
}

export function useLogsFor(habitId: string): LogIndex {
  const { logsByHabit } = useAppData();
  return logsByHabit.get(habitId) ?? new Map();
}

/** Optimistic update helper: patch cache, run remote op, refetch on settle. */
function useOptimistic<V>(patch: (d: AppData, v: V) => AppData, run: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onMutate: async (v: V) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<AppData>(KEY);
      if (prev) qc.setQueryData(KEY, patch(prev, v));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

// ---------- logs ----------

export type LogInput = { habit_id: string; date: DateKey } & Partial<Pick<HabitLog, "value" | "status" | "checked" | "note">>;

export function useSetLog() {
  return useOptimistic<LogInput>(
    (d, v) => {
      const existing = d.logs.find((l) => l.habit_id === v.habit_id && l.date === v.date);
      const merged: HabitLog = {
        habit_id: v.habit_id,
        date: v.date,
        value: v.value ?? existing?.value ?? 0,
        status: v.status ?? existing?.status ?? "progress",
        checked: v.checked ?? existing?.checked ?? [],
        note: v.note ?? existing?.note ?? null,
      };
      return { ...d, logs: [...d.logs.filter((l) => l !== existing), merged] };
    },
    async (v) => {
      const sb = supabase();
      const { data: existing } = await sb
        .from("habit_logs")
        .select("value,status,checked,note")
        .eq("habit_id", v.habit_id)
        .eq("date", v.date)
        .maybeSingle();
      const row = {
        habit_id: v.habit_id,
        date: v.date,
        value: v.value ?? existing?.value ?? 0,
        status: v.status ?? existing?.status ?? "progress",
        checked: v.checked ?? existing?.checked ?? [],
        note: v.note ?? existing?.note ?? null,
        updated_at: new Date().toISOString(),
      };
      check(await sb.from("habit_logs").upsert(row, { onConflict: "habit_id,date" }));
    },
  );
}

export function useClearLog() {
  return useOptimistic<{ habit_id: string; date: DateKey }>(
    (d, v) => ({ ...d, logs: d.logs.filter((l) => !(l.habit_id === v.habit_id && l.date === v.date)) }),
    async (v) => check(await supabase().from("habit_logs").delete().eq("habit_id", v.habit_id).eq("date", v.date)),
  );
}

// ---------- habits ----------

export type HabitInput = Omit<Habit, "id" | "created_at"> & { id?: string };

export function useSaveHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (h: HabitInput) => {
      const sb = supabase();
      const res = h.id
        ? await sb.from("habits").update(h).eq("id", h.id).select().single()
        : await sb.from("habits").insert(h).select().single();
      return check(res) as Habit;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteHabit() {
  return useOptimistic<string>(
    (d, id) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) }),
    async (id) => check(await supabase().from("habits").delete().eq("id", id)),
  );
}

export function useReorderHabits() {
  return useOptimistic<{ id: string; sort: number }[]>(
    (d, rows) => ({
      ...d,
      habits: d.habits
        .map((h) => ({ ...h, sort: rows.find((r) => r.id === h.id)?.sort ?? h.sort }))
        .sort((a, b) => a.sort - b.sort),
    }),
    async (rows) => {
      const sb = supabase();
      await Promise.all(rows.map((r) => sb.from("habits").update({ sort: r.sort }).eq("id", r.id)));
    },
  );
}

// ---------- groups ----------

export type GroupInput = Omit<Group, "id"> & { id?: string };

export function useSaveGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (g: GroupInput) => {
      const sb = supabase();
      const res = g.id ? await sb.from("groups").update(g).eq("id", g.id) : await sb.from("groups").insert(g);
      check(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteGroup() {
  return useOptimistic<string>(
    (d, id) => ({
      ...d,
      groups: d.groups.filter((g) => g.id !== id),
      habits: d.habits.map((h) => (h.group_id === id ? { ...h, group_id: null } : h)),
    }),
    async (id) => check(await supabase().from("groups").delete().eq("id", id)),
  );
}

// ---------- vacations ----------

export function useAddVacation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Omit<Vacation, "id">) => check(await supabase().from("vacations").insert(v)),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteVacation() {
  return useOptimistic<string>(
    (d, id) => ({ ...d, vacations: d.vacations.filter((v) => v.id !== id) }),
    async (id) => check(await supabase().from("vacations").delete().eq("id", id)),
  );
}

// ---------- timers ----------

export function useStartTimer() {
  return useOptimistic<{ habit_id: string; remainingMinutes: number | null }>(
    (d, v) => ({
      ...d,
      timers: [
        ...d.timers.filter((t) => t.habit_id !== v.habit_id),
        { habit_id: v.habit_id, started_at: new Date().toISOString(), notify_at: null },
      ],
    }),
    async (v) => {
      const now = Date.now();
      const notify_at = v.remainingMinutes && v.remainingMinutes > 0 ? new Date(now + v.remainingMinutes * 60_000).toISOString() : null;
      check(
        await supabase()
          .from("timers")
          .upsert({ habit_id: v.habit_id, started_at: new Date(now).toISOString(), notify_at, notified: false }),
      );
    },
  );
}

export function useStopTimer() {
  return useOptimistic<string>(
    (d, habitId) => ({ ...d, timers: d.timers.filter((t) => t.habit_id !== habitId) }),
    async (habitId) => check(await supabase().from("timers").delete().eq("habit_id", habitId)),
  );
}

// ---------- profile ----------

export function useUpdateProfile() {
  return useOptimistic<Partial<Profile> & { id: string }>(
    (d, v) => ({ ...d, profile: d.profile ? { ...d.profile, ...v } : (v as Profile) }),
    async (v) => check(await supabase().from("profiles").upsert(v)),
  );
}
