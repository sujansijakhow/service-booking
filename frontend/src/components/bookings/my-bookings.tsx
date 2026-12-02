"use client";

import { useMemo, useState } from "react";

import { BookingCard } from "@/components/bookings/booking-card";
import { BookingsSkeleton } from "@/components/bookings/bookings-skeleton";
import { CancelBookingDialog } from "@/components/bookings/cancel-booking-dialog";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useBookings } from "@/hooks/use-bookings";
import { useUrlParams } from "@/hooks/use-url-params";
import { getErrorMessage } from "@/lib/api/errors";
import { BOOKING_STATUSES, STATUS_LABEL, isBookingStatus } from "@/lib/booking-status";
import { parseBookingFilters, toBookingApiParams } from "@/lib/booking-filters";
import { parseId } from "@/lib/ids";
import type { Booking } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MyBookings() {
    const { searchParams, update } = useUrlParams();
    const filters = useMemo(() => parseBookingFilters(searchParams), [searchParams]);
    const query = useBookings(toBookingApiParams(filters));
    const [toCancel, setToCancel] = useState<Booking | null>(null);
    const createdId = parseId(searchParams.get("created"));

    function renderList() {
        if (query.isPending) return <BookingsSkeleton />;

        if (query.isError) {
            return (
                <ErrorState
                    message={getErrorMessage(query.error)}
                    onRetry={() => void query.refetch()}
                />
            );
        }

        const { items, total, page, pages } = query.data;

        if (items.length === 0) {
            if (total > 0) {
                return (
                    <EmptyState
                        title="No bookings on this page"
                        action={
                            <ButtonLink href="/my-bookings" variant="secondary">
                                Go to the first page
                            </ButtonLink>
                        }
                    />
                );
            }

            return filters.status ? (
                <EmptyState
                    title={`No ${STATUS_LABEL[filters.status].toLowerCase()} bookings`}
                    description="Try another status to see more of your bookings."
                />
            ) : (
                <EmptyState
                    title="You have no bookings yet"
                    description="Pick a service and book a time that suits you."
                    action={<ButtonLink href="/services">Browse services</ButtonLink>}
                />
            );
        }

        return (
            <>
                <p aria-live="polite" className="mb-3 text-[13px] text-slate-600">
                    Showing {items.length} of {total} {total === 1 ? "booking" : "bookings"}
                </p>

                <div
                    aria-busy={query.isPlaceholderData}
                    className={cn(
                        "flex flex-col gap-3 transition-opacity",
                        query.isPlaceholderData && "opacity-60",
                    )}
                >
                    {items.map((booking) => (
                        <BookingCard key={booking.id} booking={booking} onCancel={setToCancel} />
                    ))}
                </div>

                <Pagination
                    page={page}
                    pages={pages}
                    onPageChange={(nextPage) =>
                        update({ page: nextPage > 1 ? String(nextPage) : null })
                    }
                />
            </>
        );
    }

    return (
        <>
            {createdId !== null && (
                <Alert tone="success" className="mb-6">
                    Booking #{createdId} created. We will email you when it is confirmed.
                </Alert>
            )}

            <div className="mb-5 w-full sm:w-52">
                <Select
                    label="Status"
                    value={filters.status ?? ""}
                    onChange={(event) => {
                        const value = event.target.value;
                        update({ status: isBookingStatus(value) ? value : null });
                    }}
                >
                    <option value="">All bookings</option>
                    {BOOKING_STATUSES.map((status) => (
                        <option key={status} value={status}>
                            {STATUS_LABEL[status]}
                        </option>
                    ))}
                </Select>
            </div>

            {renderList()}

            <CancelBookingDialog booking={toCancel} onClose={() => setToCancel(null)} />
        </>
    );
}
