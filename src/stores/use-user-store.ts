"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BookingWithDetails } from "@/lib/types";

type UserStore = {
  sessionToken: string | null;
  cachedBookings: BookingWithDetails[];
  setSessionToken: (token: string | null) => void;
  setCachedBookings: (bookings: BookingWithDetails[]) => void;
  resetUser: () => void;
};

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      sessionToken: null,
      cachedBookings: [],
      setSessionToken: (token) => set({ sessionToken: token }),
      setCachedBookings: (bookings) => set({ cachedBookings: bookings }),
      resetUser: () => set({ sessionToken: null, cachedBookings: [] }),
    }),
    {
      name: "aeromanage-user-store",
      partialize: (state) => ({
        sessionToken: state.sessionToken,
      }),
    },
  ),
);
