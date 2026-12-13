-- Run once AFTER existing in_posts.sql. Additive; no existing rows deleted.
begin;
alter table public.in_posts
 add column if not exists content_format text not null default 'plain',
 add column if not exists seo_title text not null default '',
 add column if not exists meta_description text not null default '',
 add column if not exists cover_image text not null default '',
 add column if not exists cover_alt text not null default '',
 add column if not exists primary_entity text not null default '',
 add column if not exists key_takeaways text[] not null default '{}',
 add column if not exists references_json jsonb not null default '[]'::jsonb;
-- Private editorial data: never exposed through the public in_posts API.
create table if not exists public.in_editorial_notes (
 post_id uuid primary key references public.in_posts(id) on delete cascade,
 focus_keyword text not null default '',
 target_prompts text not null default '',
 core_thesis text not null default ''
);
alter table public.in_editorial_notes enable row level security;
revoke all on public.in_editorial_notes from anon;
grant select,insert,update,delete on public.in_editorial_notes to authenticated;
drop policy if exists in_notes_admin on public.in_editorial_notes;
create policy in_notes_admin on public.in_editorial_notes for all to authenticated
 using (exists(select 1 from public.portfolio_admins where user_id=auth.uid()))
 with check (exists(select 1 from public.portfolio_admins where user_id=auth.uid()));
commit;
