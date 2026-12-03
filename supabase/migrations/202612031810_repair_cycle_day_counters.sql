-- Repair active cycle counters from authoritative claimed earning releases.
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
    ),
    'status',
    case when greatest(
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
    ) <= 0 then 'expired' else 'active' end
  )
)
where d.data->'cycle'->>'status'='active';