-- Links an event to the Business or Resource (a row in `locations`) that is
-- hosting it. Chosen in the mobile Create Event flow ("Hosted by":
-- Business / Resource / Add new). Nullable — the field is optional.
--
-- Apply to Dev (wsbacfyffzctiiqlnhkq) first, then Production
-- (xoqohyzwzbdxfyhwcbdd). Idempotent — safe to re-run.

alter table public.events
  add column if not exists hosted_by_location_id uuid references public.locations(id) on delete set null;

create index if not exists events_hosted_by_location_id_idx on public.events (hosted_by_location_id);
