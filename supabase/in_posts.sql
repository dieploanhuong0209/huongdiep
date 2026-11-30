-- Run in the existing Supabase project. Does not alter Out data.
create table if not exists public.in_posts (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null, category text not null check (category in ('Trends','Strategy','Skills','Life')),
 excerpt text not null, body text not null, tags text[] not null default '{}',
 published_at timestamptz, updated_at timestamptz not null default now()
);
alter table public.in_posts enable row level security;
grant select on public.in_posts to anon, authenticated;
grant insert, update, delete on public.in_posts to authenticated;
drop policy if exists in_public_read on public.in_posts;
create policy in_public_read on public.in_posts for select to anon, authenticated using (published_at is not null and published_at <= now());
drop policy if exists in_admin_access on public.in_posts;
create policy in_admin_access on public.in_posts for all to authenticated using (exists(select 1 from public.portfolio_admins where user_id=auth.uid())) with check (exists(select 1 from public.portfolio_admins where user_id=auth.uid()));
create index if not exists in_posts_date_idx on public.in_posts(published_at desc);
