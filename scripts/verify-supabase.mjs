import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const email = process.env.SEED_TEST_EMAIL ?? "traveler@example.com";
const password = process.env.SEED_TEST_PASSWORD ?? "FlightDemo123!";

const pass = (message) => console.log(`ok - ${message}`);
const warn = (message) => console.warn(`warn - ${message}`);

const fail = (message) => {
  console.error(`error - ${message}`);
  process.exit(1);
};

const isPlaceholder = (value) =>
  !value ||
  value.includes("your-project") ||
  value.includes("your-anon-key") ||
  value.includes("your-service-role");

const withTimeout = (promise, ms, message) => {
  let timeout;
  const timeoutPromise = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(new Error(message)), ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() =>
    clearTimeout(timeout),
  );
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const createSupabaseClient = (key) =>
  createClient(supabaseUrl, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

const ensureTestUser = async () => {
  const supabase = createSupabaseClient(supabaseKey);
  const result = await supabase.auth.signInWithPassword({ email, password });

  if (!result.error) {
    pass(`Auth sign-in works for ${email}`);
    return supabase;
  }

  if (isPlaceholder(serviceRoleKey)) {
    throw new Error(
      `Auth sign-in failed for ${email}: ${result.error.message}. Add SUPABASE_SERVICE_ROLE_KEY and run npm run seed:user, or create this user in Supabase Auth.`,
    );
  }

  const admin = createSupabaseClient(serviceRoleKey);
  const { data: users, error: listError } = await admin.auth.admin.listUsers();

  if (listError) {
    throw new Error(`Could not inspect auth users: ${listError.message}`);
  }

  const existing = users.users.find((user) => user.email === email);

  if (existing) {
    throw new Error(
      `Auth sign-in failed for existing user ${email}: ${result.error.message}. Update SEED_TEST_EMAIL/SEED_TEST_PASSWORD or reset that user's password in Supabase.`,
    );
  }

  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createError) {
    throw new Error(`Could not create test user: ${createError.message}`);
  }

  pass(`Created confirmed test user ${email}`);

  const retry = await supabase.auth.signInWithPassword({ email, password });

  if (retry.error) {
    throw new Error(`Auth sign-in still failed: ${retry.error.message}`);
  }

  pass(`Auth sign-in works for ${email}`);
  return supabase;
};

const findBookableSeat = async (supabase) => {
  const minDeparture = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
  const { data: flights, error: flightsError } = await supabase
    .from("flights")
    .select("id, flight_no, origin, destination, departs_at")
    .neq("status", "cancelled")
    .gt("departs_at", minDeparture)
    .order("departs_at", { ascending: true })
    .limit(10);

  if (flightsError) {
    throw new Error(`Could not read flights: ${flightsError.message}`);
  }

  for (const flight of flights ?? []) {
    const { data: seats, error: seatsError } = await supabase
      .from("seats")
      .select("id, seat_number")
      .eq("flight_id", flight.id)
      .eq("is_available", true)
      .order("seat_number", { ascending: true })
      .limit(1);

    if (seatsError) {
      throw new Error(`Could not read seats: ${seatsError.message}`);
    }

    if (seats?.[0]) {
      return { flight, seat: seats[0] };
    }
  }

  throw new Error(
    "No future flight with an available seat was found. Re-run the seed migration with future dates or add a test flight/seat.",
  );
};

const subscribeToSeatUpdates = async (supabase, seatId) => {
  let resolveChange;
  let rejectChange;
  let resolveReady;
  let rejectReady;

  const changePromise = withTimeout(
    new Promise((resolve, reject) => {
      resolveChange = resolve;
      rejectChange = reject;
    }),
    15000,
    "Realtime did not receive the seat update within 15 seconds.",
  );

  const readyPromise = withTimeout(
    new Promise((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    }),
    10000,
    "Realtime subscription did not become ready within 10 seconds.",
  );

  const channel = supabase
    .channel(`verify-seat-${seatId}-${Date.now()}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "seats",
        filter: `id=eq.${seatId}`,
      },
      (payload) => resolveChange(payload),
    )
    .subscribe((status, error) => {
      if (status === "SUBSCRIBED") {
        resolveReady();
        return;
      }

      if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) {
        const message = error?.message ? `: ${error.message}` : "";
        const failure = new Error(`Realtime subscription ${status}${message}`);
        rejectReady(failure);
        rejectChange(failure);
      }
    });

  await readyPromise;
  pass("Realtime subscription is ready for public.seats updates");
  await sleep(1500);

  return { channel, changePromise };
};

const cleanupBooking = async (bookingId, seatId) => {
  if (isPlaceholder(serviceRoleKey)) {
    warn(`Left cancelled verification booking ${bookingId}; add service key to auto-clean it.`);
    return;
  }

  const admin = createSupabaseClient(serviceRoleKey);
  const { error } = await admin.from("bookings").delete().eq("id", bookingId);

  if (error) {
    warn(`Could not remove verification booking ${bookingId}: ${error.message}`);
    return;
  }

  pass("Removed the verification booking with the service key");

  if (!seatId) {
    return;
  }

  const { count, error: countError } = await admin
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("seat_id", seatId)
    .neq("status", "cancelled");

  if (countError) {
    warn(`Could not confirm active bookings for cleanup seat: ${countError.message}`);
    return;
  }

  if ((count ?? 0) > 0) {
    return;
  }

  const { error: seatError } = await admin
    .from("seats")
    .update({ is_available: true })
    .eq("id", seatId);

  if (seatError) {
    warn(`Could not restore verification seat availability: ${seatError.message}`);
  }
};

const main = async () => {
  if (isPlaceholder(supabaseUrl)) {
    fail("Set NEXT_PUBLIC_SUPABASE_URL in .env.local first.");
  }

  if (isPlaceholder(supabaseKey)) {
    fail("Set NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local first.");
  }

  try {
    new URL(supabaseUrl);
  } catch {
    fail("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }

  const supabase = createSupabaseClient(supabaseKey);

  const { count: flightCount, error: flightCountError } = await supabase
    .from("flights")
    .select("id", { count: "exact", head: true });

  if (flightCountError) {
    throw new Error(`flights table check failed: ${flightCountError.message}`);
  }

  pass(`flights table is readable (${flightCount ?? 0} rows)`);

  const { count: seatCount, error: seatCountError } = await supabase
    .from("seats")
    .select("id", { count: "exact", head: true });

  if (seatCountError) {
    throw new Error(`seats table check failed: ${seatCountError.message}`);
  }

  pass(`seats table is readable (${seatCount ?? 0} rows)`);

  const authedSupabase = await ensureTestUser();
  const { flight, seat } = await findBookableSeat(authedSupabase);
  pass(`Found bookable seat ${seat.seat_number} on ${flight.flight_no}`);

  let bookingId;
  let channel;

  try {
    const subscription = await subscribeToSeatUpdates(authedSupabase, seat.id);
    channel = subscription.channel;

    const { data, error } = await authedSupabase.rpc("reserve_seat_for_booking", {
      p_flight_id: flight.id,
      p_passenger: {
        dob: "1990-01-01",
        full_name: "Verification Passenger",
        nationality: "US",
        passport_no: `VERIFY${Date.now().toString().slice(-6)}`,
      },
      p_seat_id: seat.id,
    });

    if (error) {
      throw new Error(`Booking RPC failed: ${error.message}`);
    }

    bookingId = data;
    pass(`Booking RPC created booking ${bookingId}`);

    await subscription.changePromise;
    pass("Realtime received the seat availability update");

    const { error: cancelError } = await authedSupabase.rpc("cancel_booking", {
      p_booking_id: bookingId,
    });

    if (cancelError) {
      throw new Error(`Cancellation RPC failed: ${cancelError.message}`);
    }

    pass("Cancellation RPC freed the seat");
  } finally {
    if (channel) {
      await authedSupabase.removeChannel(channel);
    }

    authedSupabase.realtime.disconnect();

    await authedSupabase.auth.signOut();

    if (bookingId) {
      await cleanupBooking(bookingId, seat.id);
    }
  }
};

main().catch((error) => fail(error.message));
