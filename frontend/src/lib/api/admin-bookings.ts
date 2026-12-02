import { apiRequest } from "@/lib/api/client";
import type { BookingListParams } from "@/lib/api/bookings";
import type { AdminBooking, BookingStatus, Page } from "@/lib/types";

export interface AdminBookingListParams extends BookingListParams {
    user_id?: number;
}

export const adminBookingsApi = {
    list: (params: AdminBookingListParams, signal?: AbortSignal) =>
        apiRequest<Page<AdminBooking>>("/admin/bookings", { query: { ...params }, signal }),

    get: (bookingId: number, signal?: AbortSignal) =>
        apiRequest<AdminBooking>(`/admin/bookings/${bookingId}`, { signal }),

    updateStatus: (bookingId: number, status: BookingStatus) =>
        apiRequest<AdminBooking>(`/admin/bookings/${bookingId}/status`, {
            method: "PATCH",
            body: { status },
        }),
};
