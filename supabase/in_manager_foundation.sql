-- Run after in_posts.sql and in_cms_upgrade.sql (included in bundle).
begin;
alter table public.in_editorial_notes
 add column if not exists topic text not null default '',
 add column if not exists query_fanout text not null default '',
 add column if not exists working_draft jsonb;
commit;
