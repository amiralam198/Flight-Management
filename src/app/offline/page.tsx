import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="flex w-full flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <WifiOff className="mx-auto size-10 text-zinc-400" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-zinc-950">
          You are offline
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-500">
          Cached flight searches and the last opened My Bookings page are still
          available. Reconnect to reserve, cancel, or reschedule seats.
        </p>
        <Link
          className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-zinc-950 px-3 text-sm font-semibold text-white hover:bg-zinc-800"
          href="/bookings"
        >
          Open my bookings
        </Link>
      </section>
    </main>
  );
}
