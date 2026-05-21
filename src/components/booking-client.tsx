"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { reserveBookingAction } from "@/app/actions";
import { formatCurrency, formatDateTime, formatSeatClass } from "@/lib/format";
import type { Flight, PassengerFormData, Seat } from "@/lib/types";
import { useFlightStore } from "@/stores/use-flight-store";
import { SeatMap } from "./seat-map";

export function BookingClient({
  flight,
  seats,
  passengers,
}: {
  flight: Flight;
  seats: Seat[];
  passengers: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const selectedFlight = useFlightStore((state) => state.selectedFlight);
  const selectedSeat = useFlightStore((state) => state.selectedSeat);
  const passengerFormData = useFlightStore((state) => state.passengerFormData);
  const setSelectedFlight = useFlightStore((state) => state.setSelectedFlight);
  const setSelectedSeat = useFlightStore((state) => state.setSelectedSeat);
  const setCurrentBookingStep = useFlightStore(
    (state) => state.setCurrentBookingStep,
  );
  const updatePassengerFormData = useFlightStore(
    (state) => state.updatePassengerFormData,
  );

  useEffect(() => {
    if (selectedFlight?.id !== flight.id) {
      setSelectedSeat(null);
    }

    setSelectedFlight({
      id: flight.id,
      flight_no: flight.flight_no,
      origin: flight.origin,
      destination: flight.destination,
      departs_at: flight.departs_at,
      arrives_at: flight.arrives_at,
      base_price: flight.base_price,
    });
  }, [flight, selectedFlight?.id, setSelectedFlight, setSelectedSeat]);

  const updatePassenger = (data: Partial<PassengerFormData>) => {
    updatePassengerFormData(data);
  };

  const totalPrice = flight.base_price + (selectedSeat?.extra_fee ?? 0);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    if (!selectedSeat) {
      setMessage("Select an available seat before confirming.");
      return;
    }

    setCurrentBookingStep("details");

    startTransition(async () => {
      const result = await reserveBookingAction({
        flightId: flight.id,
        seatId: selectedSeat.id,
        passenger: passengerFormData,
      });

      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      setCurrentBookingStep("confirmation");
      router.push(`/confirmation/${result.bookingId}`);
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
      <SeatMap flightId={flight.id} initialSeats={seats} />

      <aside className="space-y-4">
        <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-teal-700">{flight.flight_no}</p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-950">
            {flight.origin} to {flight.destination}
          </h1>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Departure</dt>
              <dd className="font-medium text-zinc-950">
                {formatDateTime(flight.departs_at)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Aircraft</dt>
              <dd className="font-medium text-zinc-950">{flight.aircraft_type}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Passengers</dt>
              <dd className="font-medium text-zinc-950">{passengers}</dd>
            </div>
          </dl>
        </section>

        <form
          className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
          onSubmit={submit}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-teal-700" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-zinc-950">
              Passenger details
            </h2>
          </div>

          <div className="mt-5 grid gap-4">
            <label className="grid gap-2 text-sm font-medium text-zinc-700">
              Full name
              <input
                className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                onChange={(event) => updatePassenger({ fullName: event.target.value })}
                required
                value={passengerFormData.fullName}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-zinc-700">
              Passport number
              <input
                className="h-11 rounded-md border border-zinc-300 px-3 uppercase outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                onChange={(event) =>
                  updatePassenger({ passportNo: event.target.value.toUpperCase() })
                }
                required
                value={passengerFormData.passportNo}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-zinc-700">
              Nationality
              <input
                className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                onChange={(event) =>
                  updatePassenger({ nationality: event.target.value })
                }
                required
                value={passengerFormData.nationality}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-zinc-700">
              Date of birth
              <input
                className="h-11 rounded-md border border-zinc-300 px-3 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                onChange={(event) => updatePassenger({ dob: event.target.value })}
                required
                type="date"
                value={passengerFormData.dob}
              />
            </label>
          </div>

          <div className="mt-5 rounded-md bg-stone-50 p-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-zinc-500">Seat</span>
              <span className="font-medium text-zinc-950">
                {selectedSeat
                  ? `${selectedSeat.seat_number} · ${formatSeatClass(
                      selectedSeat.class,
                    )}`
                  : "Not selected"}
              </span>
            </div>
            <div className="mt-3 flex justify-between gap-4 text-sm">
              <span className="text-zinc-500">Total</span>
              <span className="text-xl font-semibold text-zinc-950">
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          {message ? (
            <div className="mt-4 flex gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{message}</span>
            </div>
          ) : null}

          <button
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending}
            type="submit"
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            {isPending ? "Reserving seat" : "Confirm booking"}
          </button>

          <Link
            className="mt-3 flex h-10 items-center justify-center rounded-md border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-stone-100"
            href="/results"
          >
            Back to results
          </Link>
        </form>
      </aside>
    </div>
  );
}
