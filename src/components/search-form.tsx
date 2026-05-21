"use client";

import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Minus, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { RouteOption, SearchQuery } from "@/lib/types";
import { useFlightStore } from "@/stores/use-flight-store";

const fallbackRoute: RouteOption = {
  origin: "Delhi",
  destination: "London",
  availableDates: [],
};

const getRoute = (
  routeOptions: RouteOption[],
  origin: string,
  destination: string,
) =>
  routeOptions.find(
    (route) => route.origin === origin && route.destination === destination,
  );

const getFirstAvailableDate = (
  routeOptions: RouteOption[],
  origin: string,
  destination: string,
) => getRoute(routeOptions, origin, destination)?.availableDates[0] ?? "";

export function SearchForm({ routeOptions }: { routeOptions: RouteOption[] }) {
  const router = useRouter();
  const storedQuery = useFlightStore((state) => state.activeSearchQuery);
  const setSearchQuery = useFlightStore((state) => state.setSearchQuery);

  const defaultRoute = routeOptions[0] ?? fallbackRoute;
  const [query, setQuery] = useState<SearchQuery>(() => {
    const origin = storedQuery?.origin ?? defaultRoute.origin;
    const destination = storedQuery?.destination ?? defaultRoute.destination;
    const routeDate = getFirstAvailableDate(routeOptions, origin, destination);
    const date = storedQuery?.date ?? routeDate;

    return {
      origin,
      destination,
      date,
      passengers: storedQuery?.passengers ?? 1,
    };
  });

  const destinations = useMemo(() => {
    const matches = routeOptions.filter((route) => route.origin === query.origin);
    return matches.length > 0 ? matches : routeOptions;
  }, [query.origin, routeOptions]);

  const origins = Array.from(new Set(routeOptions.map((route) => route.origin)));

  const update = <Key extends keyof SearchQuery>(
    key: Key,
    value: SearchQuery[Key],
  ) => {
    setQuery((current) => {
      const next = { ...current, [key]: value };
      if (key === "origin") {
        const firstRoute = routeOptions.find((route) => route.origin === value);
        const firstDestination = firstRoute?.destination;
        next.destination = firstDestination ?? next.destination;
        next.date = firstRoute?.availableDates[0] ?? next.date;
      }

      if (key === "destination") {
        next.date =
          getFirstAvailableDate(routeOptions, next.origin, String(value)) ??
          next.date;
      }

      return next;
    });
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchQuery(query);
    const params = new URLSearchParams({
      origin: query.origin,
      destination: query.destination,
      date: query.date,
      passengers: String(query.passengers),
    });
    router.push(`/results?${params.toString()}`);
  };

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <label className="grid gap-2 text-sm font-medium text-zinc-700">
        Origin
        <span className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <select
            className="h-11 w-full rounded-md border border-zinc-300 bg-white pl-10 pr-3 text-zinc-950 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            onChange={(event) => update("origin", event.target.value)}
            value={query.origin}
          >
            {origins.map((origin) => (
              <option key={origin} value={origin}>
                {origin}
              </option>
            ))}
          </select>
        </span>
      </label>

      <label className="grid gap-2 text-sm font-medium text-zinc-700">
        Destination
        <span className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <select
            className="h-11 w-full rounded-md border border-zinc-300 bg-white pl-10 pr-3 text-zinc-950 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            onChange={(event) => update("destination", event.target.value)}
            value={query.destination}
          >
            {destinations.map((route) => (
              <option key={`${route.origin}-${route.destination}`} value={route.destination}>
                {route.destination}
              </option>
            ))}
          </select>
        </span>
      </label>

      <label className="grid gap-2 text-sm font-medium text-zinc-700">
        Departure date
        <span className="relative">
          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            className="h-11 w-full rounded-md border border-zinc-300 bg-white pl-10 pr-3 text-zinc-950 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
            onChange={(event) => update("date", event.target.value)}
            type="date"
            value={query.date}
          />
        </span>
      </label>

      <div className="grid gap-2 text-sm font-medium text-zinc-700">
        Passengers
        <div className="flex h-11 items-center justify-between rounded-md border border-zinc-300 bg-white px-2">
          <button
            className="flex size-9 items-center justify-center rounded-md text-zinc-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={query.passengers <= 1}
            onClick={() => update("passengers", Math.max(1, query.passengers - 1))}
            title="Decrease passengers"
            type="button"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <span className="min-w-12 text-center text-base font-semibold text-zinc-950">
            {query.passengers}
          </span>
          <button
            className="flex size-9 items-center justify-center rounded-md text-zinc-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={query.passengers >= 6}
            onClick={() => update("passengers", Math.min(6, query.passengers + 1))}
            title="Increase passengers"
            type="button"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <button
        className="mt-2 flex h-12 items-center justify-center gap-2 rounded-md bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        type="submit"
      >
        <Search className="size-4" aria-hidden="true" />
        Search flights
      </button>
    </form>
  );
}
