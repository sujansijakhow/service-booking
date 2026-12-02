import { z } from "zod";

import { validateBookingTime } from "@/lib/datetime";

const PHONE_PATTERN = /^\+?[0-9][0-9 -]{5,17}[0-9]$/;

export const bookingSchema = z.object({
    scheduled_at: z
        .string()
        .min(1, "Choose a date and time")
        .superRefine((value, context) => {
            const message = validateBookingTime(value);
            if (message) context.addIssue({ code: "custom", message });
        }),
    contact_phone: z
        .string()
        .trim()
        .regex(PHONE_PATTERN, "Enter a valid phone number, for example +977 9812345678"),
    address: z
        .string()
        .trim()
        .min(5, "Enter your full address")
        .max(255, "Address must be 255 characters or fewer"),
    notes: z.string().trim().max(1000, "Notes must be 1000 characters or fewer"),
});

export type BookingValues = z.infer<typeof bookingSchema>;
