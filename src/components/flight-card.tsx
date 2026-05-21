import Link from "next/link";
import { ArrowRight, Clock3, Plane, UsersRound } from "lucide-react";
import type { Flight } from "@/lib/types";
import {
  formatCurrency,
  formatDateTime,
  formatDuration,
  statusLabel,
} from "@/lib/format";

export function FlightCard({
  flight,
  passengers,
}: {
  flight: Flight;
  passengers: number;
}) {
  const bookingParams = new URLSearchParams({
    passengers: String(passengers),
  });

  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-2 text-lg font-semibold text-zinc-950">
              <Plane className="size-5 text-teal-700" aria-hidden="true" />
              {flight.flight_no}
            </span>
            <span className="rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-zinc-600">
              {flight.aircraft_type}
            </span>
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
              {statusLabel(flight.status)}
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
            <div>
              <p className="text-sm text-zinc-500">{flight.origin}</p>
              <p className="text-base font-semibold text-zinc-950">
                {formatDateTime(flight.departs_at)}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              <span className="h-px w-10 bg-zinc-300" />
              <Clock3 className="size-4" aria-hidden="true" />
              {formatDuration(flight.departs_at, flight.arrives_at)}
              <span className="h-px w-10 bg-zinc-300" />
            </div>
            <div className="sm:text-right">
              <p className="text-sm text-zinc-500">{flight.destination}</p>
              <p className="text-base font-semibold text-zinc-950">
                {formatDateTime(flight.arrives_at)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 lg:min-w-64">
          <div className="rounded-md border border-zinc-200 bg-stone-50 p-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-zinc-500">From</span>
              <span className="text-xl font-semibold text-zinc-950">
                {formatCurrency(flight.base_price)}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-md bg-white px-2 py-1 text-zinc-700 ring-1 ring-zinc-200">
                Economy
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-zinc-700 ring-1 ring-zinc-200">
                Business +{formatCurrency(180)}
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-zinc-700 ring-1 ring-zinc-200">
                First +{formatCurrency(420)}
              </span>
            </div>
          </div>
          <Link
            className="flex h-11 items-center justify-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
            href={`/booking/${flight.id}?${bookingParams.toString()}`}
          >
            <UsersRound className="size-4" aria-hidden="true" />
            Select seats
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
