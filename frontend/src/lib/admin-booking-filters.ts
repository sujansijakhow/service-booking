import type { AdminBookingListParams } from "@/lib/api/admin-bookings";
import { isBookingStatus } from "@/lib/booking-status";
import { isDateInput, nepalDayStartIso } from "@/lib/datetime";
import { MAX_PAGE } from "@/lib/service-filters";
import type { BookingStatus } from "@/lib/types";

export const ADMIN_BOOKINGS_PAGE_SIZE = 10;

export interface AdminBookingFilters {
    page: number;
    status: BookingStatus | null;
    from: string;
    to: string;
}

export function parseAdminBookingFilters(params: URLSearchParams): AdminBookingFilters {
    const page = Number.parseInt(params.get("page") ?? "1", 10);
    const status = params.get("status");
    const from = params.get("from") ?? "";
    const to = params.get("to") ?? "";
    const validFrom = isDateInput(from) ? from : "";
    const validTo = isDateInput(to) ? to : "";

    return {
        page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
        status: isBookingStatus(status) ? status : null,
        from: validFrom,
        to: validFrom && validTo && validFrom > validTo ? "" : validTo,
    };
}

export function toAdminBookingApiParams(filters: AdminBookingFilters): AdminBookingListParams {
    return {
        page: filters.page,
        page_size: ADMIN_BOOKINGS_PAGE_SIZE,
        status: filters.status ?? undefined,
        date_from: filters.from ? nepalDayStartIso(filters.from) : undefined,
        date_to: filters.to ? nepalDayStartIso(filters.to, 1) : undefined,
    };
}

export function hasAdminBookingFilters(filters: AdminBookingFilters): boolean {
    return Boolean(filters.status || filters.from || filters.to);
}
