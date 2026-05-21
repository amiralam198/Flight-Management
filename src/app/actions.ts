"use server";

import { revalidatePath } from "next/cache";
import type { Json, PassengerFormData } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ActionResult =
  | { ok: true; bookingId?: string }
  | { ok: false; message: string };

const passengerPayload = (passenger: PassengerFormData): Json => ({
  full_name: passenger.fullName.trim(),
  passport_no: passenger.passportNo.trim(),
  nationality: passenger.nationality.trim(),
  dob: passenger.dob,
});

export async function reserveBookingAction(input: {
  flightId: string;
  seatId: string;
  passenger: PassengerFormData;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Demo mode is read-only. Configure Supabase environment variables to reserve seats.",
    };
  }

  if (
    !input.flightId ||
    !input.seatId ||
    !input.passenger.fullName.trim() ||
    !input.passenger.passportNo.trim() ||
    !input.passenger.nationality.trim() ||
    !input.passenger.dob
  ) {
    return { ok: false, message: "Complete passenger details and select a seat." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sign in before completing a booking." };
  }

  const { data, error } = await supabase.rpc("reserve_seat_for_booking", {
    p_flight_id: input.flightId,
    p_seat_id: input.seatId,
    p_passenger: passengerPayload(input.passenger),
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/bookings");
  revalidatePath(`/booking/${input.flightId}`);

  return { ok: true, bookingId: data };
}

export async function cancelBookingAction(bookingId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Demo mode is read-only. Configure Supabase environment variables to cancel bookings.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/bookings");
  return { ok: true };
}

export async function rescheduleBookingAction(input: {
  bookingId: string;
  newFlightId: string;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Demo mode is read-only. Configure Supabase environment variables to reschedule bookings.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("reschedule_booking", {
    p_booking_id: input.bookingId,
    p_new_flight_id: input.newFlightId,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/bookings");
  revalidatePath(`/confirmation/${input.bookingId}`);

  return { ok: true };
}
