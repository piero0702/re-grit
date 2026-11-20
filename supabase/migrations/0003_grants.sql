-- Newer Supabase projects don't expose tables created via SQL to the Data API automatically.
-- Grant access explicitly. RLS policies (0001) still restrict each user to their own rows.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.groups,
  public.habits,
  public.habit_logs,
  public.vacations,
  public.timers,
  public.push_subscriptions
to authenticated;

grant all on
  public.profiles,
  public.groups,
  public.habits,
  public.habit_logs,
  public.vacations,
  public.timers,
  public.push_subscriptions,
  public.reminder_sends
to service_role;
