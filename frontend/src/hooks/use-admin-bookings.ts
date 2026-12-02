import {
    keepPreviousData,
    skipToken,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import { adminBookingsApi, type AdminBookingListParams } from "@/lib/api/admin-bookings";
import type { AdminBooking, BookingStatus } from "@/lib/types";

export const adminBookingKeys = {
    all: ["admin", "bookings"] as const,
    list: (params: AdminBookingListParams) => ["admin", "bookings", "list", params] as const,
    detail: (bookingId: number) => ["admin", "bookings", "detail", bookingId] as const,
};

export function useAdminBookings(params: AdminBookingListParams) {
    return useQuery({
        queryKey: adminBookingKeys.list(params),
        queryFn: ({ signal }) => adminBookingsApi.list(params, signal),
        placeholderData: keepPreviousData,
    });
}

export function useAdminBooking(bookingId: number | null, initial: AdminBooking | null) {
    return useQuery({
        queryKey: adminBookingKeys.detail(bookingId ?? 0),
        queryFn:
            bookingId === null
                ? skipToken
                : ({ signal }) => adminBookingsApi.get(bookingId, signal),
        placeholderData: initial ?? undefined,
    });
}

export function useUpdateBookingStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, status }: { id: number; status: BookingStatus }) =>
            adminBookingsApi.updateStatus(id, status),
        onSettled: () => queryClient.invalidateQueries({ queryKey: adminBookingKeys.all }),
    });
}
