import type { BookingWithDetails, Flight, RouteOption, Seat, SeatClass } from "@/lib/types";

const today = new Date();
const day = 24 * 60 * 60 * 1000;

const at = (daysFromNow: number, hour: number, minute = 0) => {
  const value = new Date(today.getTime() + daysFromNow * day);
  value.setHours(hour, minute, 0, 0);
  return value.toISOString();
};

export const demoFlights: Flight[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    flight_no: "AM101",
    origin: "Delhi",
    destination: "London",
    departs_at: at(3, 8, 45),
    arrives_at: at(3, 20, 15),
    aircraft_type: "Boeing 787-9",
    status: "scheduled",
    base_price: 720,
  },
  {
    id: "11111111-1111-4111-8111-111111111112",
    flight_no: "AM103",
    origin: "Delhi",
    destination: "London",
    departs_at: at(4, 18, 10),
    arrives_at: at(5, 6, 5),
    aircraft_type: "Airbus A350-900",
    status: "scheduled",
    base_price: 790,
  },
  {
    id: "22222222-2222-4222-8222-222222222221",
    flight_no: "AM210",
    origin: "San Francisco",
    destination: "Tokyo",
    departs_at: at(3, 11, 30),
    arrives_at: at(4, 15, 5),
    aircraft_type: "Boeing 777-300ER",
    status: "scheduled",
    base_price: 940,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    flight_no: "AM214",
    origin: "San Francisco",
    destination: "Tokyo",
    departs_at: at(5, 15, 20),
    arrives_at: at(6, 19, 10),
    aircraft_type: "Boeing 787-10",
    status: "delayed",
    base_price: 880,
  },
  {
    id: "33333333-3333-4333-8333-333333333331",
    flight_no: "AM320",
    origin: "Chicago",
    destination: "Miami",
    departs_at: at(2, 7, 5),
    arrives_at: at(2, 11, 0),
    aircraft_type: "Airbus A321neo",
    status: "scheduled",
    base_price: 260,
  },
  {
    id: "33333333-3333-4333-8333-333333333332",
    flight_no: "AM326",
    origin: "Chicago",
    destination: "Miami",
    departs_at: at(4, 16, 15),
    arrives_at: at(4, 20, 5),
    aircraft_type: "Boeing 737 MAX 8",
    status: "boarding",
    base_price: 310,
  },
  {
    id: "44444444-4444-4444-8444-444444444441",
    flight_no: "AM430",
    origin: "Seattle",
    destination: "Denver",
    departs_at: at(2, 9, 40),
    arrives_at: at(2, 12, 25),
    aircraft_type: "Airbus A220-300",
    status: "scheduled",
    base_price: 210,
  },
  {
    id: "44444444-4444-4444-8444-444444444442",
    flight_no: "AM436",
    origin: "Seattle",
    destination: "Denver",
    departs_at: at(6, 19, 30),
    arrives_at: at(6, 22, 15),
    aircraft_type: "Embraer E195-E2",
    status: "scheduled",
    base_price: 185,
  },
];

const classForRow = (row: number): SeatClass => {
  if (row <= 2) return "first";
  if (row <= 6) return "business";
  return "economy";
};

const feeForClass = (seatClass: SeatClass) => {
  if (seatClass === "first") return 420;
  if (seatClass === "business") return 180;
  return 0;
};

export const buildDemoSeats = (flightId: string): Seat[] => {
  const columns = ["A", "B", "C", "D", "E", "F"];
  const seats: Seat[] = [];

  for (let row = 1; row <= 18; row += 1) {
    const seatClass = classForRow(row);
    const activeColumns = seatClass === "economy" ? columns : columns.slice(0, 4);

    activeColumns.forEach((column, index) => {
      const seatNumber = `${row}${column}`;
      seats.push({
        id: `${flightId}-${seatNumber}`,
        flight_id: flightId,
        seat_number: seatNumber,
        class: seatClass,
        is_available: !(row === 8 && index < 2) && !(row === 14 && column === "C"),
        extra_fee: feeForClass(seatClass),
      });
    });
  }

  return seats;
};

export const demoSeats = demoFlights.flatMap((flight) => buildDemoSeats(flight.id));

export const demoBookings: BookingWithDetails[] = [];

export const demoRouteOptions: RouteOption[] = Array.from(
  new Map(
    demoFlights.map((flight) => {
      const routeKey = `${flight.origin}-${flight.destination}`;
      const availableDates = demoFlights
        .filter(
          (candidate) =>
            candidate.origin === flight.origin &&
            candidate.destination === flight.destination &&
            candidate.status !== "cancelled",
        )
        .map((candidate) => candidate.departs_at.slice(0, 10))
        .sort();

      return [
        routeKey,
        {
          origin: flight.origin,
          destination: flight.destination,
          availableDates: Array.from(new Set(availableDates)),
        },
      ];
    }),
  ).values(),
);
