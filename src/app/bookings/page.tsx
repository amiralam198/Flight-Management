import { BookingsClient } from "@/components/bookings-client";
import {
  getAlternativesForBookings,
  getCurrentUserBookings,
} from "@/lib/flight-data";

export default async function BookingsPage() {
  const bookings = await getCurrentUserBookings();
  const alternatives = await getAlternativesForBookings(bookings);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-teal-700">Manage trips</p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-950">My bookings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
          Confirmed, rescheduled, and cancelled bookings are listed with live
          status, route details, and cancellation rules enforced by the database.
        </p>
      </section>
      <BookingsClient alternatives={alternatives} bookings={bookings} />
    </main>
  );
}
