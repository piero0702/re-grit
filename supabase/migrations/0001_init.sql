-- Habit tracker schema. Run in Supabase: SQL Editor -> paste -> Run.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  timezone text not null default 'America/Lima',
  streaks_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  icon text not null default '📁',
  color text not null default '#6366f1',
  sort int not null default 0,
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete set null,
  name text not null,
  description text,
  icon text not null default '✅',
  color text not null default '#22c55e',
  kind text not null default 'check' check (kind in ('check', 'count', 'timer', 'checklist')),
  goal_type text not null default 'build' check (goal_type in ('build', 'quit')),
  goal numeric not null default 1,
  unit text,
  schedule jsonb not null default '{"type":"daily"}',
  start_date date not null default current_date,
  reminders text[] not null default '{}',
  checklist text[] not null default '{}',
  exclude_from_progress boolean not null default false,
  archived boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  date date not null,
  value numeric not null default 0,
  status text not null default 'progress' check (status in ('progress', 'done', 'failed', 'skipped')),
  checked int[] not null default '{}',
  note text,
  updated_at timestamptz not null default now(),
  unique (habit_id, date)
);
create index if not exists habit_logs_user_date on public.habit_logs (user_id, date);

create table if not exists public.vacations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  check (end_date >= start_date)
);

create table if not exists public.timers (
  habit_id uuid primary key references public.habits (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  notify_at timestamptz,
  notified boolean not null default false
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Dedupe table so a reminder is sent at most once per habit/day/time.
create table if not exists public.reminder_sends (
  habit_id uuid not null references public.habits (id) on delete cascade,
  date date not null,
  time text not null,
  primary key (habit_id, date, time)
);

-- Row Level Security: every user only sees their own rows.
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.vacations enable row level security;
alter table public.timers enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_sends enable row level security; -- server only (service role)

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own groups" on public.groups for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own habits" on public.habits for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own logs" on public.habit_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own vacations" on public.vacations for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own timers" on public.timers for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own push" on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Create a profile row automatically on sign-up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
