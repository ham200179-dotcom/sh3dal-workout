-- Ruby fit: public profiles with fully open permissions (no login / no PIN)
-- Run this as a NEW script in Supabase SQL Editor. It does not drop or alter old tables.
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

create table if not exists public.profile_state (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.profile_state enable row level security;

drop policy if exists "public profiles select" on public.profiles;
drop policy if exists "public profiles insert" on public.profiles;
drop policy if exists "public profiles update" on public.profiles;
drop policy if exists "public profiles delete" on public.profiles;
create policy "public profiles select" on public.profiles for select to anon, authenticated using (true);
create policy "public profiles insert" on public.profiles for insert to anon, authenticated with check (true);
create policy "public profiles update" on public.profiles for update to anon, authenticated using (true) with check (true);
create policy "public profiles delete" on public.profiles for delete to anon, authenticated using (true);

drop policy if exists "public profile state select" on public.profile_state;
drop policy if exists "public profile state insert" on public.profile_state;
drop policy if exists "public profile state update" on public.profile_state;
drop policy if exists "public profile state delete" on public.profile_state;
create policy "public profile state select" on public.profile_state for select to anon, authenticated using (true);
create policy "public profile state insert" on public.profile_state for insert to anon, authenticated with check (true);
create policy "public profile state update" on public.profile_state for update to anon, authenticated using (true) with check (true);
create policy "public profile state delete" on public.profile_state for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.profile_state to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('exercise-images', 'exercise-images', true)
on conflict (id) do update set public = true;

drop policy if exists "public exercise images read" on storage.objects;
drop policy if exists "public exercise images insert" on storage.objects;
drop policy if exists "public exercise images update" on storage.objects;
drop policy if exists "public exercise images delete" on storage.objects;
create policy "public exercise images read" on storage.objects for select to anon, authenticated using (bucket_id = 'exercise-images');
create policy "public exercise images insert" on storage.objects for insert to anon, authenticated with check (bucket_id = 'exercise-images');
create policy "public exercise images update" on storage.objects for update to anon, authenticated using (bucket_id = 'exercise-images') with check (bucket_id = 'exercise-images');
create policy "public exercise images delete" on storage.objects for delete to anon, authenticated using (bucket_id = 'exercise-images');
