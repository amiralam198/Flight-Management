# AeroManage Flight Management

Responsive flight booking app built with Next.js App Router, Supabase, Zustand, Tailwind CSS, and next-pwa.

## Features

- Flight search by origin, destination, date, and passenger count
- Results with prices, duration, aircraft, status, and cabin options
- Booking flow with passenger details, generated PNR, and seat assignment
- Interactive seat map with first, business, and economy zones
- Supabase Realtime subscription on `seats` for live availability updates
- My Bookings dashboard with status badges, rescheduling, and cancellation
- Atomic RPCs for seat reservation, cancellation, and rescheduling
- DB trigger rejects cancellations within 2 hours of departure
- Zustand stores with `persist` and `partialize` excluding passport numbers
- Installable PWA with offline fallback and runtime caching

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Without Supabase variables, the app runs in read-only demo mode with local flight and seat data. Booking writes, auth, realtime updates, cancellation, and rescheduling require Supabase.

## Supabase Setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Run the SQL files in order from `supabase/migrations`.

With the Supabase CLI:

```bash
npx supabase@latest login
npx supabase@latest link --project-ref <your-project-ref>
npx supabase@latest db push
```

Or paste each migration into the Supabase SQL Editor in filename order:

```text
supabase/migrations/001_flight_management_schema.sql
supabase/migrations/002_seed_flights_and_seats.sql
```

4. Enable Realtime for the `seats` table if your project does not apply the migration publication statement automatically.
5. Create a seed test user:

```bash
npm run seed:user
```

Default test credentials:

- Email: `traveler@example.com`
- Password: `FlightDemo123!`

6. Verify the Supabase integration:

```bash
npm run verify:supabase
```

The verification checks table reads, auth sign-in, booking RPC writes, a Realtime `seats` update, cancellation, and cleanup when the service key is available.

## Database Notes

- `flights` and `seats` are readable by anonymous and authenticated users for search and seat maps.
- `bookings`, `passengers`, and `reschedules` have RLS select policies scoped to `auth.uid()`.
- Writes are handled through `security definer` RPCs instead of direct client table updates.
- `reserve_seat_for_booking` locks the selected seat row with `for update`, checks availability, marks it unavailable, creates the booking, and inserts passenger details in one transaction.
- `cancel_booking` updates booking status and frees the seat atomically.
- `reschedule_booking` validates the same route, picks an available seat in the same cabin class, records the fee, and updates the booking atomically.

## Zustand Stores

`useFlightStore` stores the active search, selected flight, selected seat, current step, and passenger form state. Its `partialize` config persists the resumable booking state but writes `passportNo` as an empty string so passport numbers are never stored in localStorage.

`useUserStore` stores the Supabase session token and in-memory cached bookings. Its persisted slice includes only `sessionToken`; cached bookings are not persisted through Zustand.

## PWA

`next-pwa` is configured in `next.config.ts`:

- `StaleWhileRevalidate` for `/api/flights/search`
- `NetworkFirst` for `/bookings`
- `CacheFirst` for static assets
- `/offline` document fallback
- Manifest at `/manifest.json` with standalone display and 192/512 icons

Run a production build before auditing:

```bash
npm run build
npm run start
```

Lighthouse 11 PWA audit result: **100/100**.

![Lighthouse PWA audit](docs/lighthouse-pwa.png)

The generated report artifacts are in `docs/lighthouse-pwa.html` and `docs/lighthouse-pwa.json`.

## Deploy

Vercel is recommended:

```bash
vercel
vercel --prod
```

Set the Supabase variables in Vercel Project Settings before deploying a production build that supports auth and writes.
