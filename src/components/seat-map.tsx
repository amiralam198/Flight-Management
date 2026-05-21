"use client";

import { Armchair } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { formatCurrency, formatSeatClass } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { Seat, SeatClass } from "@/lib/types";
import { useFlightStore } from "@/stores/use-flight-store";

const zoneOrder: SeatClass[] = ["first", "business", "economy"];
const columns = ["A", "B", "C", "D", "E", "F"];

const parseSeat = (seatNumber: string) => {
  const match = /^(\d+)([A-Z])$/.exec(seatNumber);
  return {
    row: match ? Number(match[1]) : 0,
    column: match ? match[2] : seatNumber,
  };
};

const seatTone = ({
  isAvailable,
  isSelected,
  isYourSeat,
  seatClass,
}: {
  isAvailable: boolean;
  isSelected: boolean;
  isYourSeat: boolean;
  seatClass: SeatClass;
}) => {
  if (isYourSeat) {
    return "border-amber-400 bg-amber-100 text-amber-950";
  }

  if (isSelected) {
    return "border-teal-700 bg-teal-700 text-white";
  }

  if (!isAvailable) {
    return "cursor-not-allowed border-zinc-300 bg-zinc-200 text-zinc-500";
  }

  if (seatClass === "first") {
    return "border-violet-200 bg-violet-50 text-violet-900 hover:border-violet-500";
  }

  if (seatClass === "business") {
    return "border-sky-200 bg-sky-50 text-sky-900 hover:border-sky-500";
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-500";
};

export function SeatMap({
  flightId,
  initialSeats,
  yourSeatId,
}: {
  flightId: string;
  initialSeats: Seat[];
  yourSeatId?: string;
}) {
  const [seats, setSeats] = useState(initialSeats);
  const selectedSeat = useFlightStore((state) => state.selectedSeat);
  const setSelectedSeat = useFlightStore((state) => state.setSelectedSeat);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`seat-map-${flightId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "seats",
          filter: `flight_id=eq.${flightId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldSeat = payload.old as Pick<Seat, "id">;
            setSeats((current) => current.filter((seat) => seat.id !== oldSeat.id));
            return;
          }

          const nextSeat = payload.new as Seat;
          setSeats((current) => {
            const exists = current.some((seat) => seat.id === nextSeat.id);
            if (!exists) {
              return [...current, nextSeat];
            }
            return current.map((seat) =>
              seat.id === nextSeat.id ? nextSeat : seat,
            );
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [flightId]);

  useEffect(() => {
    if (!selectedSeat) {
      return;
    }

    const latest = seats.find((seat) => seat.id === selectedSeat.id);
    if (latest && !latest.is_available && latest.id !== yourSeatId) {
      setSelectedSeat(null);
    }
  }, [selectedSeat, seats, setSelectedSeat, yourSeatId]);

  const zones = useMemo(
    () =>
      zoneOrder.map((zone) => {
        const zoneSeats = seats
          .filter((seat) => seat.class === zone)
          .sort((left, right) => {
            const parsedLeft = parseSeat(left.seat_number);
            const parsedRight = parseSeat(right.seat_number);
            return parsedLeft.row - parsedRight.row || parsedLeft.column.localeCompare(parsedRight.column);
          });
        const rows = Array.from(
          new Set(zoneSeats.map((seat) => parseSeat(seat.seat_number).row)),
        );
        return { zone, seats: zoneSeats, rows };
      }),
    [seats],
  );

  return (
    <div className="rounded-lg border border-zinc-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 p-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">Seat map</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Realtime availability updates when Supabase is configured.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-md bg-emerald-50 px-2 py-1 text-emerald-900 ring-1 ring-emerald-200">
            Available
          </span>
          <span className="rounded-md bg-teal-700 px-2 py-1 text-white">
            Selected
          </span>
          <span className="rounded-md bg-zinc-200 px-2 py-1 text-zinc-600">
            Occupied
          </span>
          <span className="rounded-md bg-amber-100 px-2 py-1 text-amber-950 ring-1 ring-amber-300">
            Your seat
          </span>
        </div>
      </div>

      <div className="max-h-[620px] overflow-auto p-4">
        <div className="min-w-[520px] space-y-6">
          {zones.map(({ zone, seats: zoneSeats, rows }) => (
            <section className="rounded-md border border-zinc-200 p-3" key={zone}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-800">
                  <Armchair className="size-4 text-teal-700" aria-hidden="true" />
                  {formatSeatClass(zone)}
                </div>
                <span className="text-xs text-zinc-500">
                  {zoneSeats.filter((seat) => seat.is_available).length} open
                </span>
              </div>
              <div className="grid gap-2">
                <div className="grid grid-cols-[32px_repeat(6,44px)] gap-2 text-center text-xs font-medium text-zinc-400">
                  <span />
                  {columns.map((column) => (
                    <span key={column}>{column}</span>
                  ))}
                </div>
                {rows.map((row) => (
                  <div
                    className="grid grid-cols-[32px_repeat(6,44px)] gap-2"
                    key={`${zone}-${row}`}
                  >
                    <span className="flex h-11 items-center justify-center text-xs font-medium text-zinc-400">
                      {row}
                    </span>
                    {columns.map((column) => {
                      const seat = zoneSeats.find(
                        (candidate) => candidate.seat_number === `${row}${column}`,
                      );

                      if (!seat) {
                        return <span aria-hidden="true" key={`${row}${column}`} />;
                      }

                      const isSelected = selectedSeat?.id === seat.id;
                      const isYourSeat = yourSeatId === seat.id;
                      const disabled = !seat.is_available && !isYourSeat;
                      const title = `${seat.seat_number} · ${formatSeatClass(
                        seat.class,
                      )} · Extra fee ${formatCurrency(seat.extra_fee)}${
                        disabled ? " · Occupied" : ""
                      }`;

                      return (
                        <button
                          className={`flex h-11 w-11 touch-manipulation items-center justify-center rounded-md border text-xs font-semibold transition ${seatTone(
                            {
                              isAvailable: seat.is_available,
                              isSelected,
                              isYourSeat,
                              seatClass: seat.class,
                            },
                          )}`}
                          disabled={disabled}
                          key={seat.id}
                          onClick={() =>
                            setSelectedSeat({
                              id: seat.id,
                              seat_number: seat.seat_number,
                              class: seat.class,
                              extra_fee: seat.extra_fee,
                              is_available: seat.is_available,
                            })
                          }
                          title={title}
                          type="button"
                        >
                          {seat.seat_number}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
