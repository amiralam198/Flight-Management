"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CircleDollarSign,
  Plane,
  RefreshCw,
  TicketX,
} from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  cancelBookingAction,
  rescheduleBookingAction,
} from "@/app/actions";
import {
  formatCurrency,
  formatDateTime,
  formatSeatClass,
  statusLabel,
} from "@/lib/format";
import type { BookingWithDetails, BookingStatus, Flight } from "@/lib/types";
import { useFlightStore } from "@/stores/use-flight-store";
import { useUserStore } from "@/stores/use-user-store";

const cacheKey = "aeromanage-bookings-cache";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseCachedBookings = (value: string | null): BookingWithDetails[] => {
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is BookingWithDetails => {
      return isRecord(item) && typeof item.id === "string";
    });
  } catch {
    return [];
  }
};

const badgeClass = (status: BookingStatus) => {
  if (status === "cancelled") {
    return "bg-rose-50 text-rose-800 ring-rose-200";
  }

  if (status === "rescheduled") {
    return "bg-amber-50 text-amber-900 ring-amber-200";
  }

  return "bg-emerald-50 text-emerald-800 ring-emerald-200";
};

export function BookingsClient({
  bookings,
  alternatives,
}: {
  bookings: BookingWithDetails[];
  alternatives: Record<string, Flight[]>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedFlights, setSelectedFlights] = useState<Record<string, string>>({});
  const cachedBookings = useUserStore((state) => state.cachedBookings);
  const setCachedBookings = useUserStore((state) => state.setCachedBookings);
  const resetBooking = useFlightStore((state) => state.resetBooking);

  useEffect(() => {
    if (bookings.length > 0) {
      setCachedBookings(bookings);
      localStorage.setItem(cacheKey, JSON.stringify(bookings));
    }
  }, [bookings, setCachedBookings]);

  const offlineBookings = useMemo(() => {
    if (bookings.length > 0) {
      return bookings;
    }

    if (cachedBookings.length > 0) {
      return cachedBookings;
    }

    if (typeof window === "undefined" || window.navigator.onLine) {
      return bookings;
    }

    return parseCachedBookings(localStorage.getItem(cacheKey));
  }, [bookings, cachedBookings]);

  const cancel = (booking: BookingWithDetails) => {
    const confirmed = window.confirm(
      `Cancel booking ${booking.pnr_code}? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setMessage(null);
    setPendingId(booking.id);

    startTransition(async () => {
      const result = await cancelBookingAction(booking.id);
      setPendingId(null);

      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      resetBooking();
      router.refresh();
    });
  };

  const reschedule = (booking: BookingWithDetails) => {
    const newFlightId = selectedFlights[booking.id];
    if (!newFlightId) {
      setMessage("Choose an alternative flight before rescheduling.");
      return;
    }

    const confirmed = window.confirm(
      `Move booking ${booking.pnr_code} to the selected flight?`,
    );

    if (!confirmed) {
      return;
    }

    setMessage(null);
    setPendingId(booking.id);

    startTransition(async () => {
      const result = await rescheduleBookingAction({
        bookingId: booking.id,
        newFlightId,
      });
      setPendingId(null);

      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      router.refresh();
    });
  };

  return (
    <div className="grid gap-5">
      {message ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {message}
        </div>
      ) : null}

      {offlineBookings.length > 0 ? (
        offlineBookings.map((booking) => {
          const bookingAlternatives = alternatives[booking.id] ?? [];
          const selectedAlternative = bookingAlternatives.find(
            (flight) => flight.id === selectedFlights[booking.id],
          );
          const fee =
            selectedAlternative && booking.flight
              ? Math.max(0, selectedAlternative.base_price - booking.flight.base_price)
              : 0;

          return (
            <article
              className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
              key={booking.id}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold text-zinc-950">
                      PNR {booking.pnr_code}
                    </span>
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-medium ring-1 ${badgeClass(
                        booking.status,
                      )}`}
                    >
                      {statusLabel(booking.status)}
                    </span>
                  </div>

                  {booking.flight ? (
                    <div className="mt-4 grid gap-3 text-sm text-zinc-700 sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <Plane className="size-4 text-teal-700" aria-hidden="true" />
                        {booking.flight.flight_no} · {booking.flight.origin} to{" "}
                        {booking.flight.destination}
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarClock
                          className="size-4 text-teal-700"
                          aria-hidden="true"
                        />
                        {formatDateTime(booking.flight.departs_at)}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                    <div className="rounded-md bg-stone-50 p-3">
                      <p className="text-zinc-500">Passenger</p>
                      <p className="mt-1 font-medium text-zinc-950">
                        {booking.passengers[0]?.full_name ?? "Passenger"}
                      </p>
                    </div>
                    <div className="rounded-md bg-stone-50 p-3">
                      <p className="text-zinc-500">Seat</p>
                      <p className="mt-1 font-medium text-zinc-950">
                        {booking.seat
                          ? `${booking.seat.seat_number} · ${formatSeatClass(
                              booking.seat.class,
                            )}`
                          : "Not assigned"}
                      </p>
                    </div>
                    <div className="rounded-md bg-stone-50 p-3">
                      <p className="text-zinc-500">Total</p>
                      <p className="mt-1 font-medium text-zinc-950">
                        {formatCurrency(booking.total_price)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 lg:w-80">
                  <div className="rounded-md border border-zinc-200 bg-stone-50 p-3">
                    <label className="grid gap-2 text-sm font-medium text-zinc-700">
                      Alternative flight
                      <select
                        className="h-10 rounded-md border border-zinc-300 bg-white px-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-zinc-100"
                        disabled={
                          booking.status === "cancelled" ||
                          bookingAlternatives.length === 0
                        }
                        onChange={(event) =>
                          setSelectedFlights((current) => ({
                            ...current,
                            [booking.id]: event.target.value,
                          }))
                        }
                        value={selectedFlights[booking.id] ?? ""}
                      >
                        <option value="">Choose flight</option>
                        {bookingAlternatives.map((flight) => (
                          <option key={flight.id} value={flight.id}>
                            {flight.flight_no} · {formatDateTime(flight.departs_at)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
                      <CircleDollarSign className="size-4" aria-hidden="true" />
                      Fee: {formatCurrency(fee)}
                    </div>
                  </div>

                  <button
                    className="flex h-10 items-center justify-center gap-2 rounded-md border border-zinc-200 bg-white text-sm font-medium text-zinc-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={
                      booking.status === "cancelled" ||
                      isPending ||
                      bookingAlternatives.length === 0
                    }
                    onClick={() => reschedule(booking)}
                    type="button"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    {pendingId === booking.id ? "Working" : "Reschedule"}
                  </button>
                  <button
                    className="flex h-10 items-center justify-center gap-2 rounded-md bg-rose-700 text-sm font-semibold text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={booking.status === "cancelled" || isPending}
                    onClick={() => cancel(booking)}
                    type="button"
                  >
                    <TicketX className="size-4" aria-hidden="true" />
                    {pendingId === booking.id ? "Working" : "Cancel"}
                  </button>
                </div>
              </div>
            </article>
          );
        })
      ) : (
        <section className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
          <CalendarClock className="size-10 text-zinc-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-950">
            No bookings yet
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
            Sign in, search for a flight, select an available seat, and confirmed
            trips will appear here.
          </p>
          <Link
            className="mt-5 flex h-10 items-center justify-center rounded-md bg-zinc-950 px-3 text-sm font-semibold text-white hover:bg-zinc-800"
            href="/"
          >
            Search flights
          </Link>
        </section>
      )}
    </div>
  );
}
