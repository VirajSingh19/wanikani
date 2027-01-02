create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  avatar_url text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'stripe',
  provider_customer_id text,
  provider_subscription_id text,
  status text not null default 'inactive',
  plan text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_status_check
    check (status in ('active', 'trialing', 'canceled', 'past_due', 'inactive')),
  constraint subscriptions_user_unique unique (user_id)
);

create table public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  level integer not null,
  status text not null default 'locked',
  unlocked_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_progress_level_check check (level between 1 and 5),
  constraint user_progress_status_check
    check (status in ('locked', 'available', 'in_progress', 'completed')),
  constraint user_progress_user_level_unique unique (user_id, level)
);

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.user_progress enable row level security;

grant select, insert, update on table public.profiles to authenticated;
grant select on table public.subscriptions to authenticated;
grant select, insert, update on table public.user_progress to authenticated;

create policy "Users can read their profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can insert their profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users can read their subscription"
on public.subscriptions for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can read their progress"
on public.user_progress for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can update their progress"
on public.user_progress for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can insert their progress"
on public.user_progress for insert
to authenticated
with check ((select auth.uid()) = user_id);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.handle_updated_at();

create trigger subscriptions_updated_at
before update on public.subscriptions
for each row execute function public.handle_updated_at();

create trigger user_progress_updated_at
before update on public.user_progress
for each row execute function public.handle_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  profile_name := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'name', ''),
    nullif(new.raw_user_meta_data->>'given_name', '')
  );

  insert into public.profiles (id, email, name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    profile_name,
    nullif(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    name = coalesce(public.profiles.name, excluded.name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

insert into public.user_progress (user_id, level, status)
select id, 1, 'available'
from public.profiles
on conflict (user_id, level) do nothing;

create or replace function public.initialize_new_user_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_progress (user_id, level, status)
  values (new.id, 1, 'available')
  on conflict (user_id, level) do nothing;
  return new;
end;
$$;

create trigger on_profile_created
after insert on public.profiles
for each row execute function public.initialize_new_user_progress();
