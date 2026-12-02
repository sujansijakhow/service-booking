import type { BookingListParams } from "@/lib/api/bookings";
import { isBookingStatus } from "@/lib/booking-status";
import { MAX_PAGE } from "@/lib/service-filters";
import type { BookingStatus } from "@/lib/types";

export const BOOKINGS_PAGE_SIZE = 10;

export interface BookingFilters {
    page: number;
    status: BookingStatus | null;
}

export function parseBookingFilters(params: URLSearchParams): BookingFilters {
    const page = Number.parseInt(params.get("page") ?? "1", 10);
    const status = params.get("status");

    return {
        page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
        status: isBookingStatus(status) ? status : null,
    };
}

export function toBookingApiParams(filters: BookingFilters): BookingListParams {
    return {
        page: filters.page,
        page_size: BOOKINGS_PAGE_SIZE,
        status: filters.status ?? undefined,
    };
}
