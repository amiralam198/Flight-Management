export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SeatClass = "economy" | "business" | "first";
export type FlightStatus = "scheduled" | "boarding" | "delayed" | "cancelled";
export type BookingStatus = "confirmed" | "rescheduled" | "cancelled";
export type BookingStep = "search" | "results" | "seat" | "details" | "confirmation";

export type Flight = {
  id: string;
  flight_no: string;
  origin: string;
  destination: string;
  departs_at: string;
  arrives_at: string;
  aircraft_type: string;
  status: FlightStatus;
  base_price: number;
};

export type Seat = {
  id: string;
  flight_id: string;
  seat_number: string;
  class: SeatClass;
  is_available: boolean;
  extra_fee: number;
};

export type Booking = {
  id: string;
  user_id: string;
  flight_id: string;
  seat_id: string;
  status: BookingStatus;
  booked_at: string;
  total_price: number;
  pnr_code: string;
};

export type Passenger = {
  id: string;
  booking_id: string;
  full_name: string;
  passport_no: string;
  nationality: string;
  dob: string;
};

export type Reschedule = {
  id: string;
  booking_id: string;
  old_flight_id: string;
  new_flight_id: string;
  requested_at: string;
  fee_charged: number;
};

export type PassengerFormData = {
  fullName: string;
  passportNo: string;
  nationality: string;
  dob: string;
};

export type SearchQuery = {
  origin: string;
  destination: string;
  date: string;
  passengers: number;
};

export type RouteOption = {
  origin: string;
  destination: string;
  availableDates: string[];
};

export type BookingWithDetails = Booking & {
  flight: Flight | null;
  seat: Seat | null;
  passengers: Passenger[];
  reschedules: Reschedule[];
};

export type Database = {
  public: {
    Tables: {
      flights: {
        Row: Flight;
        Insert: Omit<Flight, "id"> & { id?: string };
        Update: Partial<Omit<Flight, "id">>;
        Relationships: [];
      };
      seats: {
        Row: Seat;
        Insert: Omit<Seat, "id"> & { id?: string };
        Update: Partial<Omit<Seat, "id">>;
        Relationships: [];
      };
      bookings: {
        Row: Booking;
        Insert: Omit<Booking, "id" | "booked_at" | "pnr_code"> & {
          id?: string;
          booked_at?: string;
          pnr_code?: string;
        };
        Update: Partial<Omit<Booking, "id" | "booked_at">>;
        Relationships: [];
      };
      passengers: {
        Row: Passenger;
        Insert: Omit<Passenger, "id"> & { id?: string };
        Update: Partial<Omit<Passenger, "id" | "booking_id">>;
        Relationships: [];
      };
      reschedules: {
        Row: Reschedule;
        Insert: Omit<Reschedule, "id" | "requested_at"> & {
          id?: string;
          requested_at?: string;
        };
        Update: Partial<Omit<Reschedule, "id" | "booking_id">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      reserve_seat_for_booking: {
        Args: {
          p_flight_id: string;
          p_seat_id: string;
          p_passenger: Json;
        };
        Returns: string;
      };
      cancel_booking: {
        Args: {
          p_booking_id: string;
        };
        Returns: boolean;
      };
      reschedule_booking: {
        Args: {
          p_booking_id: string;
          p_new_flight_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
