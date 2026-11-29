begin;

create table if not exists public.poems (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,128}$'),
  title text not null default '',
  content text not null default '',
  tags text[] not null default '{}',
  category text not null default '',
  status text not null default 'draft' check (status in ('fragment', 'draft', 'developing', 'finished')),
  archive_locked boolean not null default false,
  favorite boolean not null default false,
  appearance jsonb not null default '{"theme":"default","motionPreset":"impact"}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_opened_at timestamptz,
  deleted_at timestamptz,
  revision bigint not null default 1 check (revision > 0),
  primary key (owner_id, id)
);

alter table public.poems enable row level security;
revoke all on table public.poems from public, anon, authenticated;
grant select, insert, update on table public.poems to authenticated;

drop policy if exists "Owner reads poems" on public.poems;
create policy "Owner reads poems" on public.poems
  for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "Owner creates poems" on public.poems;
create policy "Owner creates poems" on public.poems
  for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "Owner updates poems" on public.poems;
create policy "Owner updates poems" on public.poems
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create or replace function public.marginalia_poem_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id then
    raise exception 'Identificadores do poema são imutáveis';
  end if;
  if old.archive_locked and (
    not new.archive_locked or new.title is distinct from old.title or new.content is distinct from old.content
  ) then
    raise exception 'Crie uma nova versão para editar um poema arquivado';
  end if;
  new.revision := old.revision + 1;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists marginalia_poem_revision on public.poems;
create trigger marginalia_poem_revision before update on public.poems
  for each row execute function public.marginalia_poem_revision();

commit;
