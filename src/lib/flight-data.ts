import "server-only";

import { demoBookings, demoFlights, demoRouteOptions, demoSeats } from "@/lib/demo-data";
import type {
  BookingWithDetails,
  Flight,
  Passenger,
  Reschedule,
  RouteOption,
  SearchQuery,
  Seat,
} from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type BookingJoinRow = {
  id: string;
  user_id: string;
  flight_id: string;
  seat_id: string;
  status: "confirmed" | "rescheduled" | "cancelled";
  booked_at: string;
  total_price: number;
  pnr_code: string;
  flight: Flight | null;
  seat: Seat | null;
  passengers: Passenger[] | null;
  reschedules: Reschedule[] | null;
};

const normalizeBooking = (booking: BookingJoinRow): BookingWithDetails => ({
  id: booking.id,
  user_id: booking.user_id,
  flight_id: booking.flight_id,
  seat_id: booking.seat_id,
  status: booking.status,
  booked_at: booking.booked_at,
  total_price: booking.total_price,
  pnr_code: booking.pnr_code,
  flight: booking.flight,
  seat: booking.seat,
  passengers: booking.passengers ?? [],
  reschedules: booking.reschedules ?? [],
});

const dateRange = (date: string) => {
  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
};

export async function getRouteOptions(): Promise<RouteOption[]> {
  if (!isSupabaseConfigured()) {
    return demoRouteOptions;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("flights")
    .select("origin,destination,departs_at")
    .neq("status", "cancelled")
    .order("origin", { ascending: true })
    .order("departs_at", { ascending: true });

  if (error || !data) {
    return demoRouteOptions;
  }

  const routes = new Map<string, RouteOption>();

  for (const flight of data) {
    const routeKey = `${flight.origin}-${flight.destination}`;
    const existing = routes.get(routeKey);
    const availableDate = flight.departs_at.slice(0, 10);

    if (existing) {
      if (!existing.availableDates.includes(availableDate)) {
        existing.availableDates.push(availableDate);
      }
      continue;
    }

    routes.set(routeKey, {
      origin: flight.origin,
      destination: flight.destination,
      availableDates: [availableDate],
    });
  }

  return Array.from(routes.values());
}

export async function searchFlights(query: Partial<SearchQuery>): Promise<Flight[]> {
  const { origin, destination, date } = query;

  if (!isSupabaseConfigured()) {
    return demoFlights.filter((flight) => {
      const routeMatches =
        (!origin || flight.origin === origin) &&
        (!destination || flight.destination === destination);
      const dateMatches = !date || flight.departs_at.slice(0, 10) === date;
      return routeMatches && dateMatches && flight.status !== "cancelled";
    });
  }

  const supabase = await createSupabaseServerClient();
  let request = supabase
    .from("flights")
    .select("*")
    .neq("status", "cancelled")
    .order("departs_at", { ascending: true });

  if (origin) {
    request = request.eq("origin", origin);
  }

  if (destination) {
    request = request.eq("destination", destination);
  }

  if (date) {
    const range = dateRange(date);
    request = request.gte("departs_at", range.start).lt("departs_at", range.end);
  }

  const { data, error } = await request;

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function getFlightById(flightId: string): Promise<Flight | null> {
  if (!isSupabaseConfigured()) {
    return demoFlights.find((flight) => flight.id === flightId) ?? null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("flights")
    .select("*")
    .eq("id", flightId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function getSeatsForFlight(flightId: string): Promise<Seat[]> {
  if (!isSupabaseConfigured()) {
    return demoSeats.filter((seat) => seat.flight_id === flightId);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("seats")
    .select("*")
    .eq("flight_id", flightId)
    .order("seat_number", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function getBookingById(
  bookingId: string,
): Promise<BookingWithDetails | null> {
  if (!isSupabaseConfigured()) {
    return demoBookings.find((booking) => booking.id === bookingId) ?? null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("*, flight:flights(*), seat:seats(*), passengers(*), reschedules(*)")
    .eq("id", bookingId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? normalizeBooking(data as unknown as BookingJoinRow) : null;
}

export async function getCurrentUserBookings(): Promise<BookingWithDetails[]> {
  if (!isSupabaseConfigured()) {
    return demoBookings;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("*, flight:flights(*), seat:seats(*), passengers(*), reschedules(*)")
    .eq("user_id", user.id)
    .order("booked_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((booking) =>
    normalizeBooking(booking as unknown as BookingJoinRow),
  );
}

export async function getAlternativesForBookings(
  bookings: BookingWithDetails[],
): Promise<Record<string, Flight[]>> {
  const alternatives: Record<string, Flight[]> = {};
  const now = new Date().toISOString();

  for (const booking of bookings) {
    if (!booking.flight || booking.status === "cancelled") {
      alternatives[booking.id] = [];
      continue;
    }

    if (!isSupabaseConfigured()) {
      alternatives[booking.id] = demoFlights.filter(
        (flight) =>
          flight.id !== booking.flight_id &&
          flight.origin === booking.flight?.origin &&
          flight.destination === booking.flight?.destination &&
          flight.departs_at > now &&
          flight.status !== "cancelled",
      );
      continue;
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("flights")
      .select("*")
      .eq("origin", booking.flight.origin)
      .eq("destination", booking.flight.destination)
      .neq("id", booking.flight_id)
      .neq("status", "cancelled")
      .gt("departs_at", now)
      .order("departs_at", { ascending: true });

    alternatives[booking.id] = error ? [] : data ?? [];
  }

  return alternatives;
}
