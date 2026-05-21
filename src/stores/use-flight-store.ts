"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  BookingStep,
  Flight,
  PassengerFormData,
  SearchQuery,
  Seat,
} from "@/lib/types";

type FlightSnapshot = Pick<
  Flight,
  | "id"
  | "flight_no"
  | "origin"
  | "destination"
  | "departs_at"
  | "arrives_at"
  | "base_price"
>;

type SeatSnapshot = Pick<
  Seat,
  "id" | "seat_number" | "class" | "extra_fee" | "is_available"
>;

type FlightStore = {
  activeSearchQuery: SearchQuery | null;
  selectedFlight: FlightSnapshot | null;
  selectedSeat: SeatSnapshot | null;
  currentBookingStep: BookingStep;
  passengerFormData: PassengerFormData;
  setSearchQuery: (query: SearchQuery) => void;
  setSelectedFlight: (flight: FlightSnapshot | null) => void;
  setSelectedSeat: (seat: SeatSnapshot | null) => void;
  setCurrentBookingStep: (step: BookingStep) => void;
  updatePassengerFormData: (data: Partial<PassengerFormData>) => void;
  resetBooking: () => void;
  resetAll: () => void;
};

const emptyPassengerForm: PassengerFormData = {
  fullName: "",
  passportNo: "",
  nationality: "",
  dob: "",
};

export const useFlightStore = create<FlightStore>()(
  persist(
    (set) => ({
      activeSearchQuery: null,
      selectedFlight: null,
      selectedSeat: null,
      currentBookingStep: "search",
      passengerFormData: emptyPassengerForm,
      setSearchQuery: (query) =>
        set({ activeSearchQuery: query, currentBookingStep: "results" }),
      setSelectedFlight: (flight) =>
        set({ selectedFlight: flight, currentBookingStep: "seat" }),
      setSelectedSeat: (seat) => set({ selectedSeat: seat }),
      setCurrentBookingStep: (step) => set({ currentBookingStep: step }),
      updatePassengerFormData: (data) =>
        set((state) => ({
          passengerFormData: { ...state.passengerFormData, ...data },
        })),
      resetBooking: () =>
        set({
          selectedFlight: null,
          selectedSeat: null,
          currentBookingStep: "search",
          passengerFormData: emptyPassengerForm,
        }),
      resetAll: () =>
        set({
          activeSearchQuery: null,
          selectedFlight: null,
          selectedSeat: null,
          currentBookingStep: "search",
          passengerFormData: emptyPassengerForm,
        }),
    }),
    {
      name: "aeromanage-flight-store",
      partialize: (state) => ({
        activeSearchQuery: state.activeSearchQuery,
        selectedFlight: state.selectedFlight,
        selectedSeat: state.selectedSeat,
        currentBookingStep: state.currentBookingStep,
        passengerFormData: {
          fullName: state.passengerFormData.fullName,
          passportNo: "",
          nationality: state.passengerFormData.nationality,
          dob: state.passengerFormData.dob,
        },
      }),
    },
  ),
);
