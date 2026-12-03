-- Enforce one claimable scheduled earning per owner/cycle.
-- Older pending releases are superseded when a newer server release exists.

alter table public.tradebot_earning_releases
  drop constraint if exists tradebot_earning_releases_status_check;

alter table public.tradebot_earning_releases
  add constraint tradebot_earning_releases_status_check
  check (status = any (array['released'::text, 'claimed'::text, 'superseded'::text]));

create or replace function public.tradebot_claim_earning_release(p_owner_key text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  rel record;
  desk_data jsonb;
  new_withdrawable bigint;
  new_ledger jsonb;
  now_utc timestamptz := now();
  owner_key_norm text := lower(trim(p_owner_key));
begin
  if nullif(owner_key_norm, '') is null then
    return jsonb_build_object('ok', false, 'error', 'Account key is required.');
  end if;

  select *
  into rel
  from public.tradebot_earning_releases
  where lower(trim(owner_key)) = owner_key_norm
    and status = 'released'
    and claimed_at is null
  order by scheduled_for desc, released_at desc
  limit 1
  for update skip locked;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'No released earning is ready to collect.');
  end if;

  update public.tradebot_earning_releases
  set status = 'superseded'
  where lower(trim(owner_key)) = owner_key_norm
    and cycle_id = rel.cycle_id
    and status = 'released'
    and claimed_at is null
    and id <> rel.id
    and scheduled_for <= rel.scheduled_for;

  select data into desk_data
  from public.tradebot_desk_states
  where lower(trim(owner_key)) = owner_key_norm
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Account state was not found.');
  end if;

  new_withdrawable := coalesce((desk_data->>'withdrawableCents')::bigint, 0) + rel.amount_cents;

  new_ledger := jsonb_build_array(
    jsonb_build_object(
      'id', 'led_' || substr(md5(rel.id || ':' || now_utc::text), 1, 16),
      'kind', 'income',
      'source', 'Scheduled earning released',
      'status', 'completed',
      'createdAt', now_utc,
      'amountCents', rel.amount_cents
    )
  ) || coalesce(desk_data->'ledger', '[]'::jsonb);

  update public.tradebot_desk_states
  set data = desk_data
    || jsonb_build_object(
      'withdrawableCents', new_withdrawable,
      'ledger', new_ledger
    ),
    updated_at = now_utc
  where lower(trim(owner_key)) = owner_key_norm;

  update public.tradebot_earning_releases
  set status = 'claimed',
      claimed_at = now_utc
  where id = rel.id;

  return jsonb_build_object(
    'ok', true,
    'releaseId', rel.id,
    'amountCents', rel.amount_cents,
    'claimedAt', now_utc,
    'withdrawableCents', new_withdrawable
  );
end;
$function$;

create or replace function public.tradebot_release_due_earnings()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  admin_data jsonb;
  settings jsonb;
  global_schedule jsonb;
  rec record;
  level_data jsonb;
  level_schedule jsonb;
  cycle jsonb;
  effective jsonb;
  now_utc timestamptz := now();
  wat timestamp := timezone('Africa/Lagos', now_utc);
  payout_time text;
  payout_h int;
  payout_m int;
  freq text;
  interval_days int;
  weekday_num int;
  anchor_date date;
  current_date_wat date := wat::date;
  due boolean;
  v_slot_key text;
  scheduled_local timestamp;
  amount bigint;
  release_id text;
  released_count int := 0;
  scanned_count int := 0;
begin
  select data into admin_data from public.tradebot_admin_states where id='default' limit 1;
  settings := coalesce(admin_data->'settings','{}'::jsonb);
  global_schedule := coalesce(admin_data->'globalEarningSchedule', settings->'globalEarningSchedule','{}'::jsonb);

  for rec in
    select owner_key, data from public.tradebot_desk_states
    where data->'cycle'->>'status'='active'
  loop
    scanned_count := scanned_count + 1;
    cycle := rec.data->'cycle';

    level_data := coalesce((
      select elem
      from jsonb_array_elements(coalesce(admin_data->'levels','[]'::jsonb)) elem
      where elem->>'id' = cycle->>'level'
      limit 1
    ), '{}'::jsonb);

    level_schedule := coalesce(level_data->'earningSchedule', cycle->'earningSchedule','{}'::jsonb);

    if coalesce((global_schedule->>'enabled')::boolean,false)
       and coalesce((level_data->>'useGlobalEarningSchedule')::boolean,true) then
      effective := global_schedule;
      freq := coalesce(effective->>'frequency','daily');
    else
      effective := level_schedule;
      freq := coalesce(effective->>'mode','once_daily');
    end if;

    payout_time := coalesce(effective->>'payoutTimeWAT','18:00');
    if payout_time !~ '^\\d{1,2}:\\d{2}$' then payout_time := '18:00'; end if;
    payout_h := split_part(payout_time,':',1)::int;
    payout_m := split_part(payout_time,':',2)::int;
    if payout_h > 23 or payout_m > 59 then payout_h := 18; payout_m := 0; end if;

    due := false;
    v_slot_key := null;
    scheduled_local := null;

    if freq in ('daily','every_day','once_daily') then
      scheduled_local := current_date_wat + make_interval(hours=>payout_h, mins=>payout_m);
      due := wat >= scheduled_local;
      v_slot_key := to_char(current_date_wat,'YYYY-MM-DD') || '@' || lpad(payout_h::text,2,'0') || ':' || lpad(payout_m::text,2,'0');

    elsif freq in ('every_n_days','every_n_day','n_days') then
      interval_days := greatest(1,coalesce((effective->>'intervalDays')::int,1));
      anchor_date := ((cycle->>'startedAt')::timestamptz at time zone 'Africa/Lagos')::date;
      if current_date_wat >= anchor_date and ((current_date_wat-anchor_date) % interval_days=0) then
        scheduled_local := current_date_wat + make_interval(hours=>payout_h, mins=>payout_m);
        due := wat >= scheduled_local;
        v_slot_key := to_char(current_date_wat,'YYYY-MM-DD') || '@' || lpad(payout_h::text,2,'0') || ':' || lpad(payout_m::text,2,'0');
      end if;

    elsif freq='weekly' then
      weekday_num := greatest(1,least(7,coalesce((effective->>'weekday')::int,1)));
      if extract(isodow from current_date_wat)::int=weekday_num then
        scheduled_local := current_date_wat + make_interval(hours=>payout_h, mins=>payout_m);
        due := wat >= scheduled_local;
        v_slot_key := to_char(current_date_wat,'YYYY-MM-DD') || '@' || lpad(payout_h::text,2,'0') || ':' || lpad(payout_m::text,2,'0');
      end if;

    elsif freq='times_per_day' then
      for payout_time in select jsonb_array_elements_text(coalesce(effective->'payoutTimesWAT','[]'::jsonb)) loop
        if payout_time ~ '^\\d{1,2}:\\d{2}$' then
          payout_h := split_part(payout_time,':',1)::int;
          payout_m := split_part(payout_time,':',2)::int;
          if payout_h<=23 and payout_m<=59 then
            scheduled_local := current_date_wat + make_interval(hours=>payout_h, mins=>payout_m);
            if wat >= scheduled_local then
              due := true;
              v_slot_key := to_char(current_date_wat,'YYYY-MM-DD') || '@' || payout_time;
              exit;
            end if;
          end if;
        end if;
      end loop;

    elsif freq='unlimited' then
      interval_days := greatest(1,coalesce((effective->>'intervalMinutes')::int,1440));
      due := not exists (
        select 1 from public.tradebot_earning_releases er
        where er.owner_key=rec.owner_key and er.cycle_id=cycle->>'id'
          and er.released_at >= now_utc - make_interval(mins=>interval_days)
          and er.status in ('released','claimed')
      );
      v_slot_key := 'interval-' || floor(extract(epoch from now_utc)/(interval_days*60))::bigint::text;
    end if;

    if due and v_slot_key is not null then
      amount := floor(((cycle->>'amountCents')::numeric*(cycle->>'rateBps')::numeric)/10000);
      if amount>0 then
        release_id := 'rel_' || substr(md5(rec.owner_key||':'||(cycle->>'id')||':'||v_slot_key),1,16);

        update public.tradebot_earning_releases
        set status = 'superseded'
        where owner_key = rec.owner_key
          and cycle_id = cycle->>'id'
          and status = 'released'
          and claimed_at is null
          and scheduled_for < (scheduled_local at time zone 'Africa/Lagos');

        insert into public.tradebot_earning_releases
          (id,owner_key,cycle_id,slot_key,scheduled_for,released_at,amount_cents,status)
        values
          (release_id,rec.owner_key,cycle->>'id',v_slot_key,
           scheduled_local at time zone 'Africa/Lagos',now_utc,amount,'released')
        on conflict (owner_key,cycle_id,slot_key) do nothing;
        if found then released_count := released_count+1; end if;
      end if;
    end if;
  end loop;

  return jsonb_build_object('ok',true,'serverNow',now_utc,'watNow',wat,
    'scannedCycles',scanned_count,'releasedCount',released_count);
end;
$function$;