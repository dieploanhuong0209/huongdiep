-- Additive migration. Apply BEFORE deploying the updated frontend.
begin;
alter table public.in_posts
 add column if not exists content_addons jsonb not null default '[]'::jsonb;
commit;
notify pgrst, 'reload schema';
