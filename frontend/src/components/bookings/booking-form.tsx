"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/form-controls";
import { useCreateBooking } from "@/hooks/use-bookings";
import { applyServerError } from "@/lib/api/form-errors";
import { minBookingInputValue, nepalInputToDate } from "@/lib/datetime";
import type { Service } from "@/lib/types";
import { bookingSchema, type BookingValues } from "@/lib/validation/booking";

export function BookingForm({ service }: { service: Service }) {
    const router = useRouter();
    const createBooking = useCreateBooking();
    const [formError, setFormError] = useState<string | null>(null);
    const [minDateTime] = useState(minBookingInputValue);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<BookingValues>({
        resolver: zodResolver(bookingSchema),
        defaultValues: { scheduled_at: "", contact_phone: "", address: "", notes: "" },
    });

    const onSubmit = handleSubmit(async (values) => {
        setFormError(null);

        try {
            const booking = await createBooking.mutateAsync({
                service_id: service.id,
                scheduled_at: nepalInputToDate(values.scheduled_at).toISOString(),
                contact_phone: values.contact_phone,
                address: values.address,
                notes: values.notes || null,
            });

            router.push(`/my-bookings?created=${booking.id}`);
        } catch (error) {
            setFormError(
                applyServerError(error, setError, {
                    formFields: ["scheduled_at", "contact_phone", "address", "notes"],
                    codes: { duplicate_booking: "scheduled_at" },
                }),
            );
        }
    });

    return (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
            {formError && <Alert>{formError}</Alert>}

            <Input
                label="Date and time"
                type="datetime-local"
                min={minDateTime}
                hint="Times are in Nepal time (NPT). Bookings need at least 1 hour notice."
                error={errors.scheduled_at?.message}
                {...register("scheduled_at")}
            />
            <Input
                label="Contact phone"
                type="tel"
                autoComplete="tel"
                placeholder="+977 9812345678"
                error={errors.contact_phone?.message}
                {...register("contact_phone")}
            />
            <Textarea
                label="Service address"
                rows={2}
                autoComplete="street-address"
                placeholder="Where should we come to?"
                error={errors.address?.message}
                {...register("address")}
            />
            <Textarea
                label="Notes (optional)"
                rows={3}
                placeholder="Anything the team should know, such as access instructions"
                error={errors.notes?.message}
                {...register("notes")}
            />

            <div className="flex flex-wrap justify-end gap-3 pt-2">
                <ButtonLink href={`/services/${service.id}`} variant="secondary">
                    Back
                </ButtonLink>
                <Button type="submit" loading={isSubmitting || createBooking.isSuccess}>
                    Request booking
                </Button>
            </div>
        </form>
    );
}
