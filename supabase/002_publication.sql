begin;

create schema if not exists marginalia_private;
revoke all on schema marginalia_private from public, anon, authenticated;
create table if not exists marginalia_private.publisher (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
revoke all on table marginalia_private.publisher from public, anon, authenticated;

create or replace function public.marginalia_can_publish()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from marginalia_private.publisher where user_id = (select auth.uid())
  );
$$;
revoke all on function public.marginalia_can_publish() from public, anon;
grant execute on function public.marginalia_can_publish() to authenticated;

create table if not exists public.published_poems (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  title text not null,
  content text not null,
  published_at timestamptz not null default now()
);
alter table public.published_poems enable row level security;
revoke all on public.published_poems from public, anon, authenticated;
grant select on public.published_poems to anon, authenticated;
grant insert, update, delete on public.published_poems to authenticated;
drop policy if exists "Read published poems" on public.published_poems;
create policy "Read published poems" on public.published_poems
  for select to anon, authenticated using (true);
drop policy if exists "Publisher creates snapshot" on public.published_poems;
create policy "Publisher creates snapshot" on public.published_poems
  for insert to authenticated with check ((select public.marginalia_can_publish()));
drop policy if exists "Publisher updates snapshot" on public.published_poems;
create policy "Publisher updates snapshot" on public.published_poems
  for update to authenticated using ((select public.marginalia_can_publish()))
  with check ((select public.marginalia_can_publish()));
drop policy if exists "Publisher removes snapshot" on public.published_poems;
create policy "Publisher removes snapshot" on public.published_poems
  for delete to authenticated using ((select public.marginalia_can_publish()));

commit;

-- Rode separadamente com o e-mail do autor para habilitar a conta:
-- insert into marginalia_private.publisher (user_id)
-- select id from auth.users where email = 'email-do-autor@exemplo.com';
