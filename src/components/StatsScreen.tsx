"use client";

import { Flame } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAppData } from "@/lib/data";
import { addDays, diffDays, parseKey, startOfWeek } from "@/lib/domain/dates";
import { dayResult } from "@/lib/domain/schedule";
import { dailyProgress, habitStats } from "@/lib/domain/stats";
import { ACHIEVEMENTS, computeStreak, streakLabel } from "@/lib/domain/streaks";
import { Card, Empty, Header, Spinner } from "./ui";

const DAYS = ["D", "L", "M", "X", "J", "V", "S"];

export function StatsScreen() {
  const { data, logsByHabit, today, isLoading } = useAppData();

  const computed = useMemo(() => {
    if (!data) return null;
    const habits = data.habits.filter((h) => !h.archived);
    const per = habits.map((h) => {
      const logs = logsByHabit.get(h.id) ?? new Map();
      return { h, streak: computeStreak(h, logs, today, data.vacations), stats: habitStats(h, logs, today, data.vacations, 30) };
    });
    const daily = Array.from({ length: 14 }, (_, i) => {
      const k = addDays(today, i - 13);
      const p = dailyProgress(habits, logsByHabit, k);
      const { y, m, d } = parseKey(k);
      return { label: `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}${d}`, pct: p.total ? Math.round((p.done / p.total) * 100) : 0 };
    });
    const countDone = (from: string, to: string) => {
      let n = 0;
      for (const h of habits) {
        const logs = logsByHabit.get(h.id);
        if (!logs) continue;
        for (const [k, l] of logs) if (k >= from && k <= to && h.goal_type === "build" && dayResult(h, l) === "done") n++;
      }
      return n;
    };
    const ws = startOfWeek(today);
    const thisWeek = countDone(ws, today);
    const lastWeek = countDone(addDays(ws, -7), addDays(ws, -1));
    const weekDays = Array.from({ length: diffDays(ws, today) + 1 }, (_, i) => addDays(ws, i));
    const weekRate = (() => {
      let done = 0, total = 0;
      for (const k of weekDays) {
        const p = dailyProgress(habits, logsByHabit, k);
        done += p.done;
        total += p.total;
      }
      return total ? done / total : null;
    })();
    const bestEver = Math.max(0, ...per.filter((p) => p.streak.unit === "day").map((p) => p.streak.best));
    return { per, daily, thisWeek, lastWeek, weekRate, bestEver };
  }, [data, logsByHabit, today]);

  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (!data || !computed) return null;
  if (computed.per.length === 0) return <><Header title="Estadísticas" /><Empty>Crea hábitos para ver estadísticas</Empty></>;

  const diff = computed.thisWeek - computed.lastWeek;

  return (
    <div className="space-y-4">
      <Header title="Estadísticas" />

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-muted">Resumen semanal</h2>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-2xl font-bold">{computed.thisWeek}</div>
            <div className="text-xs text-muted">completados</div>
          </div>
          <div>
            <div className={`text-2xl font-bold ${diff >= 0 ? "text-success" : "text-danger"}`}>{diff >= 0 ? `+${diff}` : diff}</div>
            <div className="text-xs text-muted">vs semana pasada</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{computed.weekRate === null ? "—" : `${Math.round(computed.weekRate * 100)}%`}</div>
            <div className="text-xs text-muted">cumplimiento</div>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-muted">Progreso diario · últimos 14 días</h2>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={computed.daily}>
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--muted)" }} axisLine={false} tickLine={false} interval={1} />
              <YAxis hide domain={[0, 100]} />
              <Tooltip formatter={(v) => [`${v}%`, "Cumplido"]} cursor={{ fill: "var(--surface-2)" }} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)" }} />
              <Bar dataKey="pct" fill="var(--accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-muted">Logros · mejor racha: {computed.bestEver} días</h2>
        <div className="grid grid-cols-5 gap-2">
          {ACHIEVEMENTS.map((n) => {
            const on = computed.bestEver >= n;
            return (
              <div key={n} className={`flex flex-col items-center rounded-xl py-2 ${on ? "bg-yellow-500/15" : "bg-surface-2 opacity-40"}`}>
                <span className="text-xl">{on ? "🏆" : "🔒"}</span>
                <span className="text-[11px] font-semibold">{n} días</span>
              </div>
            );
          })}
        </div>
      </Card>

      <h2 className="px-1 pt-2 text-sm font-semibold text-muted">Por hábito</h2>
      <div className="space-y-2">
        {computed.per
          .sort((a, b) => (b.stats.completionRate ?? -1) - (a.stats.completionRate ?? -1))
          .map(({ h, streak, stats }) => (
            <Link key={h.id} href={`/habits/${h.id}`} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl text-xl" style={{ background: `${h.color}26` }}>{h.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{h.name}</div>
                <div className="flex items-center gap-1 text-xs text-muted">
                  <Flame className="size-3.5 text-orange-500" /> {streakLabel(streak.current, streak.unit)} · mejor {streak.best}
                </div>
              </div>
              <div className="w-14 text-right">
                <div className="font-bold">{stats.completionRate === null ? "—" : `${Math.round(stats.completionRate * 100)}%`}</div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full" style={{ width: `${(stats.completionRate ?? 0) * 100}%`, background: h.color }} />
                </div>
              </div>
            </Link>
          ))}
      </div>
    </div>
  );
}
