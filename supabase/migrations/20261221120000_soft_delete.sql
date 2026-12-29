-- Soft delete for events, locations (businesses + resources) and prides.
--
-- CMS bulk delete stamps `deleted_at` instead of removing the row, so a
-- deletion can be undone (set deleted_at back to NULL) and related rows
-- (bookmarks in collection_*_links, event -> pride links, ...) stay intact.
-- The app hides any row where deleted_at IS NOT NULL.
--
-- Apply to Dev (wsbacfyffzctiiqlnhkq) first, then Production
-- (xoqohyzwzbdxfyhwcbdd). Idempotent — safe to re-run.
--
-- No RLS change is needed: the CMS soft-delete is a plain UPDATE, which the
-- same super-admin UPDATE policies that already power approve/reject cover.
-- If a bulk delete reports "blocked", check UPDATE policies on these tables.

alter table public.events    add column if not exists deleted_at timestamptz;
alter table public.events    add column if not exists deleted_by uuid references auth.users(id) on delete set null;

alter table public.locations add column if not exists deleted_at timestamptz;
alter table public.locations add column if not exists deleted_by uuid references auth.users(id) on delete set null;

alter table public.prides    add column if not exists deleted_at timestamptz;
alter table public.prides    add column if not exists deleted_by uuid references auth.users(id) on delete set null;

-- Most rows are live, so index only the (rare) deleted ones — keeps the index
-- tiny and makes a future "Recently deleted" / restore view cheap.
create index if not exists idx_events_deleted_at    on public.events    (deleted_at) where deleted_at is not null;
create index if not exists idx_locations_deleted_at on public.locations (deleted_at) where deleted_at is not null;
create index if not exists idx_prides_deleted_at    on public.prides    (deleted_at) where deleted_at is not null;
