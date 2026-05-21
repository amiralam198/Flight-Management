insert into public.flights (
  id,
  flight_no,
  origin,
  destination,
  departs_at,
  arrives_at,
  aircraft_type,
  status,
  base_price
)
values
  ('11111111-1111-4111-8111-111111111111', 'AM101', 'New York', 'London', '2026-05-22 08:45:00+00', '2026-05-22 20:15:00+00', 'Boeing 787-9', 'scheduled', 720),
  ('11111111-1111-4111-8111-111111111112', 'AM103', 'New York', 'London', '2026-05-23 18:10:00+00', '2026-05-24 06:05:00+00', 'Airbus A350-900', 'scheduled', 790),
  ('22222222-2222-4222-8222-222222222221', 'AM210', 'San Francisco', 'Tokyo', '2026-05-22 11:30:00+00', '2026-05-23 15:05:00+00', 'Boeing 777-300ER', 'scheduled', 940),
  ('22222222-2222-4222-8222-222222222222', 'AM214', 'San Francisco', 'Tokyo', '2026-05-24 15:20:00+00', '2026-05-25 19:10:00+00', 'Boeing 787-10', 'delayed', 880),
  ('33333333-3333-4333-8333-333333333331', 'AM320', 'Chicago', 'Miami', '2026-05-21 07:05:00+00', '2026-05-21 11:00:00+00', 'Airbus A321neo', 'scheduled', 260),
  ('33333333-3333-4333-8333-333333333332', 'AM326', 'Chicago', 'Miami', '2026-05-23 16:15:00+00', '2026-05-23 20:05:00+00', 'Boeing 737 MAX 8', 'boarding', 310),
  ('44444444-4444-4444-8444-444444444441', 'AM430', 'Seattle', 'Denver', '2026-05-21 09:40:00+00', '2026-05-21 12:25:00+00', 'Airbus A220-300', 'scheduled', 210),
  ('44444444-4444-4444-8444-444444444442', 'AM436', 'Seattle', 'Denver', '2026-05-25 19:30:00+00', '2026-05-25 22:15:00+00', 'Embraer E195-E2', 'scheduled', 185)
on conflict (id) do update
set flight_no = excluded.flight_no,
    origin = excluded.origin,
    destination = excluded.destination,
    departs_at = excluded.departs_at,
    arrives_at = excluded.arrives_at,
    aircraft_type = excluded.aircraft_type,
    status = excluded.status,
    base_price = excluded.base_price;

with seat_rows as (
  select
    f.id as flight_id,
    rows.row_number,
    columns.column_name,
    case
      when rows.row_number <= 2 then 'first'
      when rows.row_number <= 6 then 'business'
      else 'economy'
    end as cabin_class,
    case
      when rows.row_number <= 2 then 420
      when rows.row_number <= 6 then 180
      else 0
    end as extra_fee
  from public.flights f
  cross join generate_series(1, 30) as rows(row_number)
  cross join lateral unnest(
    case
      when rows.row_number <= 6 then array['A', 'B', 'C', 'D']
      else array['A', 'B', 'C', 'D', 'E', 'F']
    end
  ) as columns(column_name)
  where f.id in (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111112',
    '22222222-2222-4222-8222-222222222221',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333331',
    '33333333-3333-4333-8333-333333333332',
    '44444444-4444-4444-8444-444444444441',
    '44444444-4444-4444-8444-444444444442'
  )
)
insert into public.seats (
  flight_id,
  seat_number,
  "class",
  is_available,
  extra_fee
)
select
  flight_id,
  row_number::text || column_name,
  cabin_class,
  true,
  extra_fee
from seat_rows
on conflict (flight_id, seat_number) do update
set "class" = excluded."class",
    extra_fee = excluded.extra_fee;
