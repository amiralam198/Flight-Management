import type { SeatClass } from "@/lib/types";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const formatCurrency = (value: number) => currencyFormatter.format(value);

export const formatDateTime = (value: string) =>
  dateTimeFormatter.format(new Date(value));

export const formatDate = (value: string) => dateFormatter.format(new Date(value));

export const formatDuration = (departsAt: string, arrivesAt: string) => {
  const totalMinutes = Math.max(
    0,
    Math.round(
      (new Date(arrivesAt).getTime() - new Date(departsAt).getTime()) / 60000,
    ),
  );
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
};

export const formatSeatClass = (seatClass: SeatClass) =>
  seatClass.charAt(0).toUpperCase() + seatClass.slice(1);

export const statusLabel = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");
