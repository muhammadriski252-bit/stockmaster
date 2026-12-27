alter table public.scanner_access
  add column if not exists connected_at timestamptz,
  add column if not exists pending_count integer not null default 0,
  add column if not exists sync_confirmed boolean not null default false,
  add column if not exists sync_confirmed_at timestamptz;

alter table public.scanner_access
  drop constraint if exists scanner_access_pending_count_check;

alter table public.scanner_access
  add constraint scanner_access_pending_count_check
  check (pending_count >= 0 and pending_count <= 5000);

create index if not exists scanner_access_so_sync_idx
  on public.scanner_access (so_id, sync_confirmed, is_active);
