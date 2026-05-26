-- pages / blocks 스키마 + RLS (Supabase Postgres)

-- updated_at 자동 갱신
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  icon text not null default '📄',
  user_id uuid not null references auth.users (id) on delete cascade,
  parent_id uuid references public.pages (id) on delete set null,
  sort_order int not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pages_user_id_idx on public.pages (user_id);
create index pages_user_id_deleted_at_idx on public.pages (user_id, deleted_at);

create trigger pages_set_updated_at
before update on public.pages
for each row
execute function public.set_updated_at();

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages (id) on delete cascade,
  type text not null,
  content text not null default '',
  checked boolean not null default false,
  sort_order int not null default 0
);

create index blocks_page_id_idx on public.blocks (page_id);

-- RLS
alter table public.pages enable row level security;
alter table public.blocks enable row level security;

create policy "pages_select_own"
  on public.pages for select
  using (auth.uid() = user_id);

create policy "pages_insert_own"
  on public.pages for insert
  with check (auth.uid() = user_id);

create policy "pages_update_own"
  on public.pages for update
  using (auth.uid() = user_id);

create policy "pages_delete_own"
  on public.pages for delete
  using (auth.uid() = user_id);

create policy "blocks_select_own"
  on public.blocks for select
  using (
    exists (
      select 1 from public.pages
      where pages.id = blocks.page_id and pages.user_id = auth.uid()
    )
  );

create policy "blocks_insert_own"
  on public.blocks for insert
  with check (
    exists (
      select 1 from public.pages
      where pages.id = blocks.page_id and pages.user_id = auth.uid()
    )
  );

create policy "blocks_update_own"
  on public.blocks for update
  using (
    exists (
      select 1 from public.pages
      where pages.id = blocks.page_id and pages.user_id = auth.uid()
    )
  );

create policy "blocks_delete_own"
  on public.blocks for delete
  using (
    exists (
      select 1 from public.pages
      where pages.id = blocks.page_id and pages.user_id = auth.uid()
    )
  );
