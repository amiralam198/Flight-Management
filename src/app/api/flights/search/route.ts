import { NextResponse, type NextRequest } from "next/server";
import { searchFlights } from "@/lib/flight-data";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const flights = await searchFlights({
    origin: searchParams.get("origin") ?? undefined,
    destination: searchParams.get("destination") ?? undefined,
    date: searchParams.get("date") ?? undefined,
    passengers: Number(searchParams.get("passengers") ?? 1),
  });

  return NextResponse.json({ flights });
}
