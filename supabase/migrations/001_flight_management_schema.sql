create extension if not exists pgcrypto;

create table if not exists public.flights (
  id uuid primary key default gen_random_uuid(),
  flight_no text not null unique,
  origin text not null,
  destination text not null,
  departs_at timestamptz not null,
  arrives_at timestamptz not null,
  aircraft_type text not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'boarding', 'delayed', 'cancelled')),
  base_price numeric(10, 2) not null check (base_price >= 0),
  check (arrives_at > departs_at)
);

create table if not exists public.seats (
  id uuid primary key default gen_random_uuid(),
  flight_id uuid not null references public.flights(id) on delete cascade,
  seat_number text not null,
  "class" text not null check ("class" in ('economy', 'business', 'first')),
  is_available boolean not null default true,
  extra_fee numeric(10, 2) not null default 0 check (extra_fee >= 0),
  unique (flight_id, seat_number)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flight_id uuid not null references public.flights(id),
  seat_id uuid not null references public.seats(id),
  status text not null default 'confirmed'
    check (status in ('confirmed', 'rescheduled', 'cancelled')),
  booked_at timestamptz not null default now(),
  total_price numeric(10, 2) not null check (total_price >= 0),
  pnr_code text not null unique
);

create table if not exists public.passengers (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  full_name text not null,
  passport_no text not null,
  nationality text not null,
  dob date not null
);

create table if not exists public.reschedules (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  old_flight_id uuid not null references public.flights(id),
  new_flight_id uuid not null references public.flights(id),
  requested_at timestamptz not null default now(),
  fee_charged numeric(10, 2) not null default 0 check (fee_charged >= 0)
);

create index if not exists flights_search_idx
  on public.flights (origin, destination, departs_at);

create index if not exists seats_flight_availability_idx
  on public.seats (flight_id, is_available, "class", seat_number);

create index if not exists bookings_user_idx
  on public.bookings (user_id, booked_at desc);

create unique index if not exists bookings_active_seat_idx
  on public.bookings (seat_id)
  where status <> 'cancelled';

create index if not exists passengers_booking_idx
  on public.passengers (booking_id);

create index if not exists reschedules_booking_idx
  on public.reschedules (booking_id);

alter table public.flights enable row level security;
alter table public.seats enable row level security;
alter table public.bookings enable row level security;
alter table public.passengers enable row level security;
alter table public.reschedules enable row level security;

drop policy if exists "Flights are readable" on public.flights;
create policy "Flights are readable"
  on public.flights
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Seats are readable" on public.seats;
create policy "Seats are readable"
  on public.seats
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users read own bookings" on public.bookings;
create policy "Users read own bookings"
  on public.bookings
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own passengers" on public.passengers;
create policy "Users read own passengers"
  on public.passengers
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.bookings b
      where b.id = passengers.booking_id
        and b.user_id = auth.uid()
    )
  );

drop policy if exists "Users read own reschedules" on public.reschedules;
create policy "Users read own reschedules"
  on public.reschedules
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.bookings b
      where b.id = reschedules.booking_id
        and b.user_id = auth.uid()
    )
  );

create or replace function public.reject_late_cancellation()
returns trigger
language plpgsql
as $$
declare
  flight_departure timestamptz;
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    select f.departs_at
      into flight_departure
    from public.flights f
    where f.id = old.flight_id;

    if flight_departure <= now() + interval '2 hours' then
      raise exception 'Cancellations within 2 hours of departure are not allowed';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists bookings_reject_late_cancellation on public.bookings;
create trigger bookings_reject_late_cancellation
  before update of status on public.bookings
  for each row
  execute function public.reject_late_cancellation();

create or replace function public.reserve_seat_for_booking(
  p_flight_id uuid,
  p_seat_id uuid,
  p_passenger jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  selected_flight public.flights%rowtype;
  selected_seat public.seats%rowtype;
  new_booking_id uuid;
  generated_pnr text;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if coalesce(p_passenger->>'full_name', '') = ''
    or coalesce(p_passenger->>'passport_no', '') = ''
    or coalesce(p_passenger->>'nationality', '') = ''
    or coalesce(p_passenger->>'dob', '') = '' then
    raise exception 'Passenger details are incomplete';
  end if;

  select *
    into selected_flight
  from public.flights
  where id = p_flight_id
    and status <> 'cancelled'
    and departs_at > now()
  for share;

  if not found then
    raise exception 'Flight is not available for booking';
  end if;

  select *
    into selected_seat
  from public.seats
  where id = p_seat_id
    and flight_id = p_flight_id
  for update;

  if not found then
    raise exception 'Seat does not belong to this flight';
  end if;

  if not selected_seat.is_available then
    raise exception 'Seat is no longer available';
  end if;

  update public.seats
    set is_available = false
  where id = selected_seat.id;

  loop
    generated_pnr := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (
      select 1 from public.bookings where pnr_code = generated_pnr
    );
  end loop;

  insert into public.bookings (
    user_id,
    flight_id,
    seat_id,
    status,
    total_price,
    pnr_code
  )
  values (
    current_user_id,
    selected_flight.id,
    selected_seat.id,
    'confirmed',
    selected_flight.base_price + selected_seat.extra_fee,
    generated_pnr
  )
  returning id into new_booking_id;

  insert into public.passengers (
    booking_id,
    full_name,
    passport_no,
    nationality,
    dob
  )
  values (
    new_booking_id,
    p_passenger->>'full_name',
    upper(p_passenger->>'passport_no'),
    p_passenger->>'nationality',
    (p_passenger->>'dob')::date
  );

  return new_booking_id;
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  selected_booking public.bookings%rowtype;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
    into selected_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if selected_booking.user_id <> current_user_id then
    raise exception 'Booking does not belong to the current user';
  end if;

  if selected_booking.status = 'cancelled' then
    return true;
  end if;

  update public.bookings
    set status = 'cancelled'
  where id = selected_booking.id;

  update public.seats
    set is_available = true
  where id = selected_booking.seat_id;

  return true;
end;
$$;

create or replace function public.reschedule_booking(
  p_booking_id uuid,
  p_new_flight_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  selected_booking public.bookings%rowtype;
  old_flight public.flights%rowtype;
  new_flight public.flights%rowtype;
  old_seat public.seats%rowtype;
  new_seat public.seats%rowtype;
  fee numeric(10, 2);
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
    into selected_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if selected_booking.user_id <> current_user_id then
    raise exception 'Booking does not belong to the current user';
  end if;

  if selected_booking.status = 'cancelled' then
    raise exception 'Cancelled bookings cannot be rescheduled';
  end if;

  select * into old_flight
  from public.flights
  where id = selected_booking.flight_id;

  select * into new_flight
  from public.flights
  where id = p_new_flight_id
    and status <> 'cancelled'
    and departs_at > now()
  for share;

  if not found then
    raise exception 'New flight is not available';
  end if;

  if old_flight.origin <> new_flight.origin
    or old_flight.destination <> new_flight.destination then
    raise exception 'Reschedule flight must be on the same route';
  end if;

  select *
    into old_seat
  from public.seats
  where id = selected_booking.seat_id
  for update;

  select *
    into new_seat
  from public.seats
  where flight_id = new_flight.id
    and "class" = old_seat."class"
    and is_available = true
  order by seat_number
  limit 1
  for update;

  if not found then
    raise exception 'No available seat in the original cabin class';
  end if;

  fee := greatest(new_flight.base_price - old_flight.base_price, 0);

  update public.seats
    set is_available = true
  where id = old_seat.id;

  update public.seats
    set is_available = false
  where id = new_seat.id;

  insert into public.reschedules (
    booking_id,
    old_flight_id,
    new_flight_id,
    fee_charged
  )
  values (
    selected_booking.id,
    old_flight.id,
    new_flight.id,
    fee
  );

  update public.bookings
    set flight_id = new_flight.id,
        seat_id = new_seat.id,
        status = 'rescheduled',
        total_price = selected_booking.total_price + fee
  where id = selected_booking.id;

  return true;
end;
$$;

grant execute on function public.reserve_seat_for_booking(uuid, uuid, jsonb) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.reschedule_booking(uuid, uuid) to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.seats;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
