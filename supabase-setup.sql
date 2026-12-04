-- Ruby fit Supabase setup
-- Run this entire script in Supabase Dashboard > SQL Editor > New query.
-- The app uses the public Publishable key; RLS protects user data.

create table if not exists public.sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.sessions enable row level security;

drop policy if exists "Users can read own sessions" on public.sessions;
create policy "Users can read own sessions" on public.sessions
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can insert own sessions" on public.sessions;
create policy "Users can insert own sessions" on public.sessions
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update own sessions" on public.sessions;
create policy "Users can update own sessions" on public.sessions
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can delete own sessions" on public.sessions;
create policy "Users can delete own sessions" on public.sessions
for delete to authenticated using (auth.uid() = user_id);


create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  custom_templates jsonb not null default '[]'::jsonb,
  custom_active jsonb,
  custom_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

drop policy if exists "Users can read own state" on public.user_state;
create policy "Users can read own state" on public.user_state
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can insert own state" on public.user_state;
create policy "Users can insert own state" on public.user_state
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update own state" on public.user_state;
create policy "Users can update own state" on public.user_state
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can delete own state" on public.user_state;
create policy "Users can delete own state" on public.user_state
for delete to authenticated using (auth.uid() = user_id);


-- Exercise photos are machine photos. The bucket is public so images can be
-- displayed on any signed-in device using their public URLs. Uploads are
-- restricted to a folder named with the authenticated user's UUID.
insert into storage.buckets (id, name, public)
values ('exercise-images', 'exercise-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Users upload own exercise images" on storage.objects;
create policy "Users upload own exercise images" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'exercise-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users update own exercise images" on storage.objects;
create policy "Users update own exercise images" on storage.objects
for update to authenticated
using (
  bucket_id = 'exercise-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'exercise-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users delete own exercise images" on storage.objects;
create policy "Users delete own exercise images" on storage.objects
for delete to authenticated
using (
  bucket_id = 'exercise-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
