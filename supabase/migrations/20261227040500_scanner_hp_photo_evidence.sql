-- Scanner HP photo evidence: attach private Storage metadata to the matching SO scan entry.
-- The active scanner_upsert_entry RPC is patched to retain photos on subsequent quantity updates.
do $$
declare
  v_def text;
  v_old text := $old$then p_entry || jsonb_build_object('id',e->>'id','createdAt',e->>'createdAt')$old$;
  v_new text := $new$then p_entry || jsonb_build_object('id',e->>'id','createdAt',e->>'createdAt')
        || case when e ? 'photos' then jsonb_build_object('photos',e->'photos') else '{}'::jsonb end$new$;
begin
  select pg_get_functiondef('public.scanner_upsert_entry(text,text,text,text,text,jsonb)'::regprocedure) into v_def;
  if position(v_old in v_def)>0 then
    execute replace(v_def,v_old,v_new);
  elsif position(v_new in v_def)=0 then
    raise exception 'scanner_upsert_entry has an unexpected definition; review before applying photo migration';
  end if;
end $$;

create or replace function public.scanner_attach_photo(
  p_so_id text,
  p_location_id text,
  p_item_key text,
  p_photo jsonb
) returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_scan_id text := 'scan_'||p_so_id||'_'||p_location_id;
  v_so jsonb;
  v_scan jsonb;
  v_entries jsonb;
  v_found boolean := false;
  v_now timestamptz := now();
begin
  select data into v_so from public.records where kind='sos' and id=p_so_id for update;
  if not found or coalesce((v_so->>'done')::boolean,false) or coalesce((v_so->>'del')::boolean,false) then
    raise exception 'Sesi Stock Opname tidak aktif';
  end if;
  select data into v_scan from public.records where kind='scans' and id=v_scan_id for update;
  if not found then raise exception 'Data hitungan Scanner tidak ditemukan'; end if;
  select exists(
    select 1 from jsonb_array_elements(coalesce(v_scan->'entries','[]'::jsonb)) e
    where e->>'itemKey'=p_item_key and not (e ? 'deletedAt')
  ) into v_found;
  if not v_found then raise exception 'Hitungan barang tidak ditemukan pada lokasi ini'; end if;
  select jsonb_agg(
    case when e->>'itemKey'=p_item_key and not (e ? 'deletedAt')
      then jsonb_set(e,'{photos}',coalesce(e->'photos','[]'::jsonb)||jsonb_build_array(p_photo),true)
      else e end order by ord
  ) into v_entries
  from jsonb_array_elements(coalesce(v_scan->'entries','[]'::jsonb)) with ordinality x(e,ord);
  update public.records
    set data=jsonb_set(jsonb_set(v_scan,'{entries}',coalesce(v_entries,'[]'::jsonb),true),'{updatedAt}',to_jsonb(v_now),true),
        rev=rev+1,updated_at=v_now
    where kind='scans' and id=v_scan_id;
  return jsonb_build_object('ok',true,'updatedAt',v_now);
end;
$$;

revoke all on function public.scanner_attach_photo(text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.scanner_attach_photo(text,text,text,jsonb) to service_role;
