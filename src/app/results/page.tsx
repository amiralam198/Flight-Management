import Link from "next/link";
import { SearchX } from "lucide-react";
import { FlightCard } from "@/components/flight-card";
import { searchFlights } from "@/lib/flight-data";

type ResultsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const param = (
  params: Record<string, string | string[] | undefined>,
  key: string,
) => {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
};

export default async function ResultsPage({ searchParams }: ResultsPageProps) {
  const params = await searchParams;
  const passengers = Math.max(1, Number(param(params, "passengers") ?? 1));
  const query = {
    origin: param(params, "origin") ?? "",
    destination: param(params, "destination") ?? "",
    date: param(params, "date") ?? "",
    passengers,
  };
  const flights = await searchFlights(query);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-teal-700">Flight results</p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-950">
            {query.origin} to {query.destination}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {query.date || "Any date"} · {passengers} passenger
            {passengers === 1 ? "" : "s"}
          </p>
        </div>
        <Link
          className="flex h-10 items-center justify-center rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700 hover:bg-stone-100"
          href="/"
        >
          Edit search
        </Link>
      </section>

      {flights.length > 0 ? (
        <section className="grid gap-4">
          {flights.map((flight) => (
            <FlightCard flight={flight} key={flight.id} passengers={passengers} />
          ))}
        </section>
      ) : (
        <section className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
          <SearchX className="size-10 text-zinc-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-950">
            No flights found
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
            Try another date or route. The seed database includes New York to
            London, San Francisco to Tokyo, Chicago to Miami, and Seattle to
            Denver.
          </p>
        </section>
      )}
    </main>
  );
}
