import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarClock, Plane, TicketCheck } from "lucide-react";
import { getBookingById } from "@/lib/flight-data";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatSeatClass,
  statusLabel,
} from "@/lib/format";

type ConfirmationPageProps = {
  params: Promise<{ bookingId: string }>;
};

export default async function ConfirmationPage({
  params,
}: ConfirmationPageProps) {
  const { bookingId } = await params;
  const booking = await getBookingById(bookingId);

  if (!booking) {
    notFound();
  }

  const passenger = booking.passengers[0];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-teal-700">
              <BadgeCheck className="size-5" aria-hidden="true" />
              Booking confirmed
            </div>
            <h1 className="mt-3 text-3xl font-semibold text-zinc-950">
              PNR {booking.pnr_code}
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Status: {statusLabel(booking.status)}
            </p>
          </div>
          <Link
            className="flex h-10 items-center justify-center gap-2 rounded-md bg-zinc-950 px-3 text-sm font-semibold text-white hover:bg-zinc-800"
            href="/bookings"
          >
            <CalendarClock className="size-4" aria-hidden="true" />
            My bookings
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-zinc-200 bg-stone-50 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-800">
              <Plane className="size-4 text-teal-700" aria-hidden="true" />
              Flight
            </div>
            {booking.flight ? (
              <dl className="grid gap-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Flight</dt>
                  <dd className="font-medium text-zinc-950">
                    {booking.flight.flight_no}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Route</dt>
                  <dd className="font-medium text-zinc-950">
                    {booking.flight.origin} to {booking.flight.destination}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-500">Departs</dt>
                  <dd className="font-medium text-zinc-950">
                    {formatDateTime(booking.flight.departs_at)}
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>

          <div className="rounded-md border border-zinc-200 bg-stone-50 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-800">
              <TicketCheck className="size-4 text-teal-700" aria-hidden="true" />
              Passenger
            </div>
            <dl className="grid gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Name</dt>
                <dd className="font-medium text-zinc-950">
                  {passenger?.full_name ?? "Passenger"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">DOB</dt>
                <dd className="font-medium text-zinc-950">
                  {passenger ? formatDate(passenger.dob) : "Not available"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Seat</dt>
                <dd className="font-medium text-zinc-950">
                  {booking.seat
                    ? `${booking.seat.seat_number} · ${formatSeatClass(
                        booking.seat.class,
                      )}`
                    : "Not assigned"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Paid</dt>
                <dd className="text-lg font-semibold text-zinc-950">
                  {formatCurrency(booking.total_price)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}
