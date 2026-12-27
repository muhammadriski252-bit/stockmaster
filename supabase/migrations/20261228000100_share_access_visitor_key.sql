alter table public.share_access_logs add column if not exists visitor_key text null;
create index if not exists share_access_logs_link_visitor_idx on public.share_access_logs (link_id, visitor_key) where visitor_key is not null;
