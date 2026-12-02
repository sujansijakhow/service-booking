import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bookingsApi, type BookingListParams } from "@/lib/api/bookings";

export const bookingKeys = {
    all: ["bookings"] as const,
    list: (params: BookingListParams) => ["bookings", "list", params] as const,
};

export function useBookings(params: BookingListParams) {
    return useQuery({
        queryKey: bookingKeys.list(params),
        queryFn: ({ signal }) => bookingsApi.list(params, signal),
        placeholderData: keepPreviousData,
    });
}

export function useCreateBooking() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: bookingsApi.create,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
    });
}

export function useCancelBooking() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (bookingId: number) => bookingsApi.cancel(bookingId),
        onSettled: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
    });
}
