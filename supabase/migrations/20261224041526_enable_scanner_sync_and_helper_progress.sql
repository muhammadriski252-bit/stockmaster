begin;

drop policy if exists records_read on public.records;
create policy records_read
on public.records
for select
to authenticated
using (
  public.my_role() = 'admin'
  or (
    public.my_role() = 'pendamping'
    and kind = any(array['items','suppliers','cats','locs','snaps','sos','photos','scans']::text[])
  )
);

create or replace function public.sos_pendamping_ok(o jsonb, n jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $function$
declare
  ol jsonb;
  nl jsonb;
  i int;
  orr jsonb;
  nrr jsonb;
  f text;
begin
  if o is null then return false; end if;
  if (o - array['lines','positionChecks','currentLocationId','currentLocationAt','scanReviewQueue'])
     is distinct from
     (n - array['lines','positionChecks','currentLocationId','currentLocationAt','scanReviewQueue']) then
    return false;
  end if;
  if jsonb_array_length(coalesce(n->'lines','[]'::jsonb)) < jsonb_array_length(coalesce(o->'lines','[]'::jsonb)) then
    return false;
  end if;
  for i in 0 .. jsonb_array_length(coalesce(o->'lines','[]'::jsonb)) - 1 loop
    ol := o->'lines'->i;
    nl := n->'lines'->i;
    foreach f in array array['final','hilang','batal','sys','auto','revisi','kode','sku','itemId'] loop
      if (ol->f) is distinct from (nl->f) then return false; end if;
    end loop;
    orr := coalesce(ol->'rounds','[]'::jsonb);
    nrr := coalesce(nl->'rounds','[]'::jsonb);
    if jsonb_array_length(nrr) < jsonb_array_length(orr) then return false; end if;
    if exists (
      select 1 from jsonb_array_elements(orr) with ordinality a(e,k)
      where e is distinct from nrr->((k-1)::int)
    ) then return false; end if;
  end loop;
  return true;
end
$function$;

create or replace function private.push_records(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  r text := public.my_role();
  it jsonb;
  k text;
  i text;
  d jsonb;
  b int;
  cur public.records%rowtype;
  got public.records%rowtype;
  res jsonb := '[]'::jsonb;
  kinds text[] := array['items','suppliers','cats','locs','snaps','sos','notes','pairs','photos','hist','imports','audit','scans'];
  pend_kinds text[] := array['sos','photos','audit','scans'];
  insert_only text[] := array['audit','snaps'];
  pend_insert_only text[] := array['audit','photos'];
begin
  if r is null then
    raise exception 'peran' using errcode = '42501';
  end if;

  for it in select * from jsonb_array_elements(p) loop
    k := it->>'kind';
    i := it->>'id';
    d := it->'data';
    b := coalesce((it->>'base')::int, 0);

    if k is null or i is null or d is null or not (k = any(kinds)) then
      res := res || jsonb_build_object('status','denied','kind',k,'id',i);
      continue;
    end if;

    select * into cur
    from public.records
    where kind = k and id = i
    for update;

    if found and cur.data = d then
      res := res || jsonb_build_object('status','ok','kind',k,'id',i,'rev',cur.rev);
      continue;
    end if;

    if r = 'pendamping' and (
      not (k = any(pend_kinds))
      or (found and k = any(pend_insert_only))
      or (k = 'sos' and not public.sos_pendamping_ok(case when found then cur.data end, d))
    ) then
      res := res || jsonb_build_object('status','denied','kind',k,'id',i);
      continue;
    end if;

    if found and k = any(insert_only)
       and not (k = 'snaps' and (cur.data - array['ket','del']) = (d - array['ket','del']))
       and not (k = 'snaps' and r = 'admin' and coalesce(d->>'purged','') = 'true' and (d - array['id','del','purged']) = '{}'::jsonb)
    then
      res := res || jsonb_build_object('status','denied','kind',k,'id',i);
      continue;
    end if;

    if found then
      if cur.rev <> b then
        res := res || jsonb_build_object('status','conflict','kind',k,'id',i,'rev',cur.rev,'data',cur.data);
        continue;
      end if;

      update public.records
      set data = d, rev = cur.rev + 1, updated_at = clock_timestamp()
      where kind = k and id = i
      returning * into got;
    else
      insert into public.records(kind,id,data)
      values (k,i,d)
      on conflict do nothing
      returning * into got;

      if not found then
        select * into cur
        from public.records
        where kind = k and id = i;
        res := res || jsonb_build_object('status','conflict','kind',k,'id',i,'rev',cur.rev,'data',cur.data);
        continue;
      end if;
    end if;

    res := res || jsonb_build_object('status','ok','kind',k,'id',i,'rev',got.rev);
  end loop;

  return res;
end
$function$;

commit;
