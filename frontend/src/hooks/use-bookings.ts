import { useMutation, useQueryClient } from "@tanstack/react-query";

import { bookingsApi } from "@/lib/api/bookings";

export const bookingKeys = {
    all: ["bookings"] as const,
};

export function useCreateBooking() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: bookingsApi.create,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
    });
}
