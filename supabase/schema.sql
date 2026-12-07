-- MediRekod database. Paste all of this into Supabase → SQL Editor → Run.
-- Every table and file is private to the account that owns it (Row Level
-- Security); nothing is readable without logging in.

-- One row per report: the merged reading as JSON, and the storage paths of
-- its page pictures, page 1 first
create table public.reports (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  pages text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- One row per person: their Medical ID and the tests pinned to Show doctor
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  medical_id jsonb,
  pins jsonb not null default '[]'
);

alter table public.reports enable row level security;
alter table public.profiles enable row level security;

create policy "Own reports only" on public.reports
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Own profile only" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Private bucket for page pictures: each person's files sit in a folder
-- named with their account id, and only they can read or add to it
insert into storage.buckets (id, name, public) values ('pages', 'pages', false);

create policy "Own page pictures only" on storage.objects
  for all to authenticated
  using (bucket_id = 'pages' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'pages' and (storage.foldername(name))[1] = (select auth.uid())::text);
