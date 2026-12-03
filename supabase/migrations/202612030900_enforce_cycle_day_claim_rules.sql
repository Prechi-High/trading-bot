-- Enforce one normal-mode earning claim per WAT calendar day and advance the
-- server-authoritative cycle day counter after every successful claim.
-- Debug/test mode may intentionally claim multiple releases on the same day.

create or replace function public.tradebot_claim_earning_release(
  p_owner_key text,
  p_debug_mode boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  rel record;
  desk_data jsonb;
  cycle jsonb;
  updated_cycle jsonb;
  new_withdrawable bigint;
  new_ledger jsonb;
  now_utc timestamptz := now();
  owner_key_norm text := lower(trim(p_owner_key));
  claimed_today boolean;
  duration_days int;
  claimed_count int;
  next_days_left int;
  cycle_expired boolean;
begin
  if nullif(owner_key_norm, '') is null then
    return jsonb_build_object('ok', false, 'error', 'Account key is required.');
  end if;

  select data into desk_data
  from public.tradebot_desk_states
  where lower(trim(owner_key)) = owner_key_norm
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Account state was not found.');
  end if;

  cycle := desk_data->'cycle';
  if coalesce(cycle->>'status','') <> 'active' then
    return jsonb_build_object('ok', false, 'error', 'No active trading cycle is running.');
  end if;

  select exists (
    select 1
    from public.tradebot_earning_releases er
    where lower(trim(er.owner_key)) = owner_key_norm
      and er.cycle_id = cycle->>'id'
      and er.status = 'claimed'
      and er.claimed_at is not null
      and (er.claimed_at at time zone 'Africa/Lagos')::date =
          (now_utc at time zone 'Africa/Lagos')::date
  ) into claimed_today;

  if claimed_today and not coalesce(p_debug_mode, false) then
    return jsonb_build_object('ok', false, 'error', 'You have already claimed your earning for today.');
  end if;

  select * into rel
  from public.tradebot_earning_releases
  where lower(trim(owner_key)) = owner_key_norm
    and cycle_id = cycle->>'id'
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

  duration_days := greatest(1, ceil(extract(epoch from (
    (cycle->>'endsAt')::timestamptz - (cycle->>'startedAt')::timestamptz
  )) / 86400.0)::int);

  select count(*)::int into claimed_count
  from public.tradebot_earning_releases er
  where lower(trim(er.owner_key)) = owner_key_norm
    and er.cycle_id = cycle->>'id'
    and er.status = 'claimed';

  next_days_left := greatest(0, duration_days - claimed_count - 1);
  cycle_expired := next_days_left <= 0;

  updated_cycle := cycle || jsonb_build_object(
    'daysLeft', next_days_left,
    'status', case when cycle_expired then 'expired' else 'active' end
  );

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
  set data = desk_data || jsonb_build_object(
      'withdrawableCents', new_withdrawable,
      'ledger', new_ledger,
      'cycle', updated_cycle,
      'accrualCents', 0
    ),
    updated_at = now_utc
  where lower(trim(owner_key)) = owner_key_norm;

  update public.tradebot_earning_releases
  set status = 'claimed', claimed_at = now_utc
  where id = rel.id;

  return jsonb_build_object(
    'ok', true,
    'releaseId', rel.id,
    'amountCents', rel.amount_cents,
    'claimedAt', now_utc,
    'withdrawableCents', new_withdrawable,
    'daysLeft', next_days_left,
    'expired', cycle_expired
  );
end;
$function$;

-- Repair existing active cycles whose daysLeft was never advanced by claims.
update public.tradebot_desk_states d
set data = jsonb_set(
  d.data,
  '{cycle}',
  (d.data->'cycle') || jsonb_build_object(
    'daysLeft',
    greatest(
      0,
      ceil(extract(epoch from (
        (d.data->'cycle'->>'endsAt')::timestamptz -
        (d.data->'cycle'->>'startedAt')::timestamptz
      )) / 86400.0)::int
      - coalesce((
        select count(*)::int
        from public.tradebot_earning_releases er
        where lower(trim(er.owner_key)) = lower(trim(d.owner_key))
          and er.cycle_id = d.data->'cycle'->>'id'
          and er.status = 'claimed'
      ), 0)
    )
  )
)
where d.data->'cycle'->>'status' = 'active';
