import type { BadgeTone } from "@/components/ui/badge";
import type { BookingStatus } from "@/lib/types";

export const BOOKING_STATUSES: readonly BookingStatus[] = [
    "PENDING",
    "CONFIRMED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
];

export const STATUS_LABEL: Record<BookingStatus, string> = {
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
};

export const ACTION_LABEL: Record<BookingStatus, string> = {
    PENDING: "Reopen",
    CONFIRMED: "Confirm",
    IN_PROGRESS: "Start work",
    COMPLETED: "Mark completed",
    CANCELLED: "Cancel",
};

export const STATUS_TONE: Record<BookingStatus, BadgeTone> = {
    PENDING: "amber",
    CONFIRMED: "indigo",
    IN_PROGRESS: "sky",
    COMPLETED: "green",
    CANCELLED: "slate",
};

export function isBookingStatus(value: string | null | undefined): value is BookingStatus {
    return BOOKING_STATUSES.some((status) => status === value);
}
