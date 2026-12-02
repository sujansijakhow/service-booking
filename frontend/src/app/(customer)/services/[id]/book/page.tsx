import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookingPage } from "@/components/bookings/booking-page";
import { Container } from "@/components/ui/container";
import { LoadingState } from "@/components/ui/states";
import { parseId } from "@/lib/ids";

export const metadata: Metadata = { title: "Book a service" };
export const instant = false;

export default function BookServicePage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <Suspense
            fallback={
                <Container className="pt-6 pb-12">
                    <LoadingState label="Loading booking form…" />
                </Container>
            }
        >
            <BookServiceRoute params={params} />
        </Suspense>
    );
}

async function BookServiceRoute({ params }: { params: Promise<{ id: string }> }) {
    const serviceId = parseId((await params).id);

    if (serviceId === null) notFound();

    return <BookingPage serviceId={serviceId} />;
}
