import { notFound } from "next/navigation";
import { BookingClient } from "@/components/booking-client";
import { getFlightById, getSeatsForFlight } from "@/lib/flight-data";

type BookingPageProps = {
  params: Promise<{ flightId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const value = (
  params: Record<string, string | string[] | undefined>,
  key: string,
) => {
  const item = params[key];
  return Array.isArray(item) ? item[0] : item;
};

export default async function BookingPage({
  params,
  searchParams,
}: BookingPageProps) {
  const { flightId } = await params;
  const query = await searchParams;
  const [flight, seats] = await Promise.all([
    getFlightById(flightId),
    getSeatsForFlight(flightId),
  ]);

  if (!flight) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <BookingClient
        flight={flight}
        passengers={Math.max(1, Number(value(query, "passengers") ?? 1))}
        seats={seats}
      />
    </main>
  );
}
