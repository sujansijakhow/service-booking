import { z } from "zod";

import { PRICE_PATTERN } from "@/lib/service-filters";

export const serviceSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Enter a service name")
        .max(150, "Name must be 150 characters or fewer"),
    category: z
        .string()
        .trim()
        .min(2, "Enter a category")
        .max(80, "Category must be 80 characters or fewer"),
    description: z.string().trim().max(2000, "Description must be 2000 characters or fewer"),
    price: z.string().trim().regex(PRICE_PATTERN, "Enter a price such as 1500 or 1500.50"),
    duration_minutes: z
        .string()
        .trim()
        .regex(/^\d{1,4}$/, "Enter whole minutes, for example 90")
        .refine((value) => {
            const minutes = Number(value);
            return minutes >= 1 && minutes <= 1440;
        }, "Duration must be between 1 and 1440 minutes"),
    is_available: z.boolean(),
});

export type ServiceFormValues = z.infer<typeof serviceSchema>;
