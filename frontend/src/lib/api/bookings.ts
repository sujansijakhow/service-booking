import { apiRequest } from "@/lib/api/client";
import type { Booking } from "@/lib/types";

export interface BookingCreateInput {
    service_id: number;
    scheduled_at: string;
    contact_phone: string;
    address: string;
    notes: string | null;
}

export const bookingsApi = {
    create: (input: BookingCreateInput) =>
        apiRequest<Booking>("/bookings", { method: "POST", body: input }),
};
