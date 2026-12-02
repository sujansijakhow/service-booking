"use client";

import Link from "next/link";

import { BookingForm } from "@/components/bookings/booking-form";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { useService } from "@/hooks/use-services";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { formatDuration, formatPrice } from "@/lib/format";

export function BookingPage({ serviceId }: { serviceId: number }) {
    const query = useService(serviceId);

    function renderBody() {
        if (query.isPending) {
            return (
                <div role="status" aria-label="Loading" className="mt-6 flex flex-wrap gap-6">
                    <Skeleton className="h-96 flex-[2_1_420px]" />
                    <Skeleton className="h-52 flex-[1_1_280px]" />
                </div>
            );
        }

        if (query.isError) {
            const notFound = query.error instanceof ApiError && query.error.status === 404;

            return (
                <div className="mt-6">
                    {notFound ? (
                        <EmptyState
                            title="Service not found"
                            action={<ButtonLink href="/services">Browse services</ButtonLink>}
                        />
                    ) : (
                        <ErrorState
                            message={getErrorMessage(query.error)}
                            onRetry={() => void query.refetch()}
                        />
                    )}
                </div>
            );
        }

        const service = query.data;

        if (!service.is_available) {
            return (
                <div className="mt-6 max-w-xl space-y-4">
                    <Alert>This service is not available for booking right now.</Alert>
                    <ButtonLink href="/services" variant="secondary">
                        Browse other services
                    </ButtonLink>
                </div>
            );
        }

        return (
            <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
                <Card className="p-7">
                    <h2 className="mb-5 text-[17px] font-semibold">Booking details</h2>
                    <BookingForm service={service} />
                </Card>

                <Card className="p-6 lg:sticky lg:top-4 lg:self-start">
                    <p className="text-sm text-slate-500">Your service</p>
                    <p className="mt-1 text-lg font-semibold">{service.name}</p>
                    <p className="mt-1 text-sm text-slate-500">
                        {service.category} · {formatDuration(service.duration_minutes)}
                    </p>

                    <div className="mt-5 flex items-baseline justify-between border-t border-slate-200 pt-4">
                        <span className="text-sm text-slate-500">Total</span>
                        <span className="text-2xl font-bold">{formatPrice(service.price)}</span>
                    </div>

                    <p className="mt-4 text-[13px] text-slate-500">
                        Your booking starts as Pending until the team confirms it. We will email you
                        at each step.
                    </p>
                </Card>
            </div>
        );
    }

    return (
        <Container className="pt-6 pb-12">
            <Link
                href={`/services/${serviceId}`}
                className="text-sm font-medium text-indigo-600 hover:underline"
            >
                ← Back to service
            </Link>
            <h1 className="mt-5 text-3xl leading-tight font-bold">Book this service</h1>
            {renderBody()}
        </Container>
    );
}
