create table if not exists public.ascend_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null check (jsonb_typeof(progress) = 'object' and octet_length(progress::text) <= 262144),
  revision uuid not null default gen_random_uuid()
);
alter table public.ascend_saves enable row level security;
revoke all on public.ascend_saves from anon, authenticated;
grant select, insert, update on public.ascend_saves to authenticated;
create policy "Read own save" on public.ascend_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own save" on public.ascend_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own save" on public.ascend_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
