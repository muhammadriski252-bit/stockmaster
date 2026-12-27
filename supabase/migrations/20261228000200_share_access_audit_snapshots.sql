alter table public.share_access_logs add column if not exists actor_id uuid null;
alter table public.share_access_logs add column if not exists before_data jsonb null;
alter table public.share_access_logs add column if not exists after_data jsonb null;
create index if not exists share_access_logs_link_created_idx on public.share_access_logs (link_id, created_at desc);
create index if not exists share_access_logs_actor_idx on public.share_access_logs (actor_id) where actor_id is not null;
