import { PlaneTakeoff, Search } from "lucide-react";
import { SearchForm } from "@/components/search-form";
import { getRouteOptions } from "@/lib/flight-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function Home() {
  const routeOptions = await getRouteOptions();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="min-h-[420px] rounded-lg border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex items-center gap-3 text-sm font-medium text-teal-700">
            <span className="flex size-9 items-center justify-center rounded-md bg-teal-50">
              <PlaneTakeoff className="size-5" aria-hidden="true" />
            </span>
            Real-time flight booking workspace
          </div>
          <div className="mt-8 max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-normal text-zinc-950 sm:text-5xl">
              AeroManage
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:text-lg">
              Search scheduled routes, pick a live seat, complete passenger
              details, then manage reschedules and cancellations from one
              responsive dashboard.
            </p>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              ["8", "seeded flights"],
              ["4", "active routes"],
              ["Live", "seat sync"],
            ].map(([value, label]) => (
              <div
                className="rounded-md border border-zinc-200 bg-stone-50 p-4"
                key={label}
              >
                <div className="text-2xl font-semibold text-zinc-950">
                  {value}
                </div>
                <div className="mt-1 text-sm text-zinc-500">{label}</div>
              </div>
            ))}
          </div>
          {!isSupabaseConfigured() ? (
            <p className="mt-6 text-sm leading-6 text-zinc-500">
              Demo mode is using local flight data. Configure Supabase
              variables and run migrations to enable auth, realtime, and
              booking writes.
            </p>
          ) : null}
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Search className="size-5 text-teal-700" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Find flights</h2>
          </div>
          <SearchForm routeOptions={routeOptions} />
        </div>
      </section>
    </main>
  );
}
