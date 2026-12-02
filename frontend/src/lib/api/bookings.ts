import { apiRequest } from "@/lib/api/client";
import type { SortOrder } from "@/lib/api/services";
import type { Booking, BookingStatus, Page } from "@/lib/types";

export interface BookingCreateInput {
    service_id: number;
    scheduled_at: string;
    contact_phone: string;
    address: string;
    notes: string | null;
}

export interface BookingListParams {
    page?: number;
    page_size?: number;
    status?: BookingStatus;
    date_from?: string;
    date_to?: string;
    service_id?: number;
    sort_by?: "scheduled_at" | "created_at" | "total_price";
    order?: SortOrder;
}

export const bookingsApi = {
    create: (input: BookingCreateInput) =>
        apiRequest<Booking>("/bookings", { method: "POST", body: input }),

    list: (params: BookingListParams, signal?: AbortSignal) =>
        apiRequest<Page<Booking>>("/bookings", { query: { ...params }, signal }),

    cancel: (bookingId: number) =>
        apiRequest<Booking>(`/bookings/${bookingId}/cancel`, { method: "POST" }),
};
