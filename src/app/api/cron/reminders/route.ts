import { addDays, nowHHMM, todayKey } from "@/lib/domain/dates";
import { dayResult, indexLogs, isOnVacation, showToday } from "@/lib/domain/schedule";
import type { Group, Habit, HabitLog, Vacation } from "@/lib/domain/types";
import { adminClient, sendToSubscriptions, type PushRow } from "@/lib/push-server";

/** Reminders whose time fell within this many minutes are still sent (tolerates cron jitter). */
const WINDOW_MIN = 10;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/**
 * Called every minute by Supabase pg_cron (see supabase/migrations/0002_cron.sql).
 * 1) Sends habit reminders that are due now and not yet completed.
 * 2) Sends "goal reached" alerts for running timers.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const admin = adminClient();
  const now = new Date();

  const [{ data: profiles }, { data: subs }] = await Promise.all([
    admin.from("profiles").select("id,timezone"),
    admin.from("push_subscriptions").select("*"),
  ]);
  const subsByUser = new Map<string, PushRow[]>();
  for (const s of (subs ?? []) as PushRow[]) subsByUser.set(s.user_id, [...(subsByUser.get(s.user_id) ?? []), s]);

  let reminders = 0;
  let timerAlerts = 0;

  for (const p of profiles ?? []) {
    const userSubs = subsByUser.get(p.id);
    if (!userSubs?.length) continue;
    const tz = p.timezone || "UTC";
    const today = todayKey(tz, now);
    const nowMin = toMin(nowHHMM(tz, now));

    const { data: habitRows } = await admin
      .from("habits")
      .select("*")
      .eq("user_id", p.id)
      .eq("archived", false)
      .neq("reminders", "{}");
    const habits = ((habitRows ?? []) as Habit[]).map((h) => ({ ...h, goal: Number(h.goal) }));

    // reminders whose time is within the window
    const candidates = habits.flatMap((h) =>
      h.reminders.filter((t) => nowMin - toMin(t) >= 0 && nowMin - toMin(t) < WINDOW_MIN).map((t) => ({ h, t })),
    );

    if (candidates.length) {
      const [{ data: groups }, { data: vacations }, { data: logs }] = await Promise.all([
        admin.from("groups").select("id,notifications_enabled").eq("user_id", p.id),
        admin.from("vacations").select("*").eq("user_id", p.id),
        admin
          .from("habit_logs")
          .select("habit_id,date,value,status,checked")
          .eq("user_id", p.id)
          .gte("date", addDays(today, -31)),
      ]);
      const muted = new Set(((groups ?? []) as Group[]).filter((g) => !g.notifications_enabled).map((g) => g.id));
      if (!isOnVacation(today, (vacations ?? []) as Vacation[])) {
        const logIdx = indexLogs(((logs ?? []) as HabitLog[]).map((l) => ({ ...l, value: Number(l.value) })));
        for (const { h, t } of candidates) {
          if (h.group_id && muted.has(h.group_id)) continue;
          const hl = logIdx.get(h.id) ?? new Map();
          if (!showToday(h, hl, today)) continue;
          const r = dayResult(h, hl.get(today));
          if (h.goal_type === "build" && (r === "done" || r === "skipped" || r === "failed")) continue;
          // claim the send (dedupe across cron runs)
          const { data: claimed } = await admin
            .from("reminder_sends")
            .upsert({ habit_id: h.id, date: today, time: t }, { onConflict: "habit_id,date,time", ignoreDuplicates: true })
            .select();
          if (!claimed?.length) continue;
          await sendToSubscriptions(admin, userSubs, {
            title: `${h.icon} ${h.name}`,
            body: h.goal_type === "quit" ? "Sigue firme hoy 💪" : reminderBody(h, hl.get(today)?.value ?? 0),
            url: `/habits/${h.id}`,
            tag: `habit-${h.id}`,
          });
          reminders++;
        }
      }
    }

    // timer goal alerts
    const { data: timers } = await admin
      .from("timers")
      .select("habit_id,notify_at")
      .eq("user_id", p.id)
      .eq("notified", false)
      .lte("notify_at", now.toISOString());
    for (const t of timers ?? []) {
      const { data: h } = await admin.from("habits").select("name,icon").eq("id", t.habit_id).maybeSingle();
      await admin.from("timers").update({ notified: true }).eq("habit_id", t.habit_id);
      await sendToSubscriptions(admin, userSubs, {
        title: `⏱️ ${h?.icon ?? ""} ${h?.name ?? "Timer"}`,
        body: "¡Meta de tiempo alcanzada! Abre la app para guardar tu progreso.",
        url: `/habits/${t.habit_id}`,
        tag: `timer-${t.habit_id}`,
      });
      timerAlerts++;
    }
  }

  // housekeeping: old dedupe rows
  await admin.from("reminder_sends").delete().lt("date", addDays(todayKey("UTC", now), -3));

  return Response.json({ ok: true, reminders, timerAlerts });
}

function reminderBody(h: Habit, value: number): string {
  if (h.kind === "count") return `Llevas ${value} de ${h.goal}${h.unit ? ` ${h.unit}` : ""}`;
  if (h.kind === "timer") return `Llevas ${Math.round(value)} de ${h.goal} min`;
  if (h.kind === "checklist") return "Tienes tareas pendientes en tu checklist";
  return "Es hora de tu hábito ✨";
}
