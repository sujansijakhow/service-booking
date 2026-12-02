import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingsSkeleton } from "@/components/bookings/bookings-skeleton";
import { MyBookings } from "@/components/bookings/my-bookings";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { title: "My bookings" };
export const instant = false;

export default function MyBookingsPage() {
    return (
        <Container className="pt-8 pb-12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl leading-tight font-bold">My bookings</h1>
                    <p className="mt-1.5 text-sm text-slate-600">
                        Your bookings and their status. You can cancel up to 2 hours before the
                        start time.
                    </p>
                </div>
                <ButtonLink href="/services">Book a service</ButtonLink>
            </div>

            <Suspense fallback={<BookingsSkeleton />}>
                <MyBookings />
            </Suspense>
        </Container>
    );
}
