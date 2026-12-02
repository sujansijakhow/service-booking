"use client";

import { useMemo, useState } from "react";

import { AdminBookingFilterBar } from "@/components/admin/admin-booking-filter-bar";
import { AdminBookingsTable } from "@/components/admin/admin-bookings-table";
import { BookingDetailsDialog } from "@/components/admin/booking-details-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { TableSkeleton } from "@/components/ui/table";
import { useAdminBookings, useUpdateBookingStatus } from "@/hooks/use-admin-bookings";
import { useUrlParams } from "@/hooks/use-url-params";
import {
    hasAdminBookingFilters,
    parseAdminBookingFilters,
    toAdminBookingApiParams,
} from "@/lib/admin-booking-filters";
import { getErrorMessage } from "@/lib/api/errors";
import { ACTION_LABEL, STATUS_LABEL } from "@/lib/booking-status";
import { formatDateTime } from "@/lib/datetime";
import type { AdminBooking, BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AdminBookings() {
    const { searchParams, update } = useUrlParams();
    const filters = useMemo(() => parseAdminBookingFilters(searchParams), [searchParams]);
    const query = useAdminBookings(toAdminBookingApiParams(filters));
    const updateStatus = useUpdateBookingStatus();

    const [details, setDetails] = useState<AdminBooking | null>(null);
    const [toCancel, setToCancel] = useState<AdminBooking | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [cancelError, setCancelError] = useState<string | null>(null);

    const pendingKey = updateStatus.isPending
        ? `${updateStatus.variables?.id}:${updateStatus.variables?.status}`
        : null;

    function clearFilters() {
        update({ status: null, from: null, to: null });
    }

    async function changeStatus(booking: AdminBooking, status: BookingStatus) {
        setActionError(null);

        try {
            await updateStatus.mutateAsync({ id: booking.id, status });
        } catch (error) {
            setActionError(getErrorMessage(error));
        }
    }

    function closeCancelDialog() {
        setCancelError(null);
        setToCancel(null);
    }

    async function confirmCancel() {
        if (!toCancel) return;

        try {
            await updateStatus.mutateAsync({ id: toCancel.id, status: "CANCELLED" });
            closeCancelDialog();
        } catch (error) {
            setCancelError(getErrorMessage(error));
        }
    }

    function renderActions(booking: AdminBooking) {
        return (
            <div className="flex flex-wrap justify-end gap-2">
                <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`View details of booking #${booking.id}`}
                    onClick={() => setDetails(booking)}
                >
                    Details
                </Button>

                {booking.allowed_transitions.map((status) =>
                    status === "CANCELLED" ? (
                        <Button
                            key={status}
                            variant="danger"
                            size="sm"
                            disabled={updateStatus.isPending}
                            aria-label={`Cancel booking #${booking.id}`}
                            onClick={() => {
                                setCancelError(null);
                                setToCancel(booking);
                            }}
                        >
                            {ACTION_LABEL[status]}
                        </Button>
                    ) : (
                        <Button
                            key={status}
                            size="sm"
                            loading={pendingKey === `${booking.id}:${status}`}
                            disabled={updateStatus.isPending}
                            aria-label={`${ACTION_LABEL[status]} for booking #${booking.id}`}
                            onClick={() => void changeStatus(booking, status)}
                        >
                            {ACTION_LABEL[status]}
                        </Button>
                    ),
                )}
            </div>
        );
    }

    function renderList() {
        if (query.isPending) return <TableSkeleton />;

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
                            <Button onClick={() => update({ page: null })}>
                                Go to the first page
                            </Button>
                        }
                    />
                );
            }

            return hasAdminBookingFilters(filters) ? (
                <EmptyState
                    title="No bookings match your filters"
                    action={<Button onClick={clearFilters}>Clear filters</Button>}
                />
            ) : (
                <EmptyState
                    title="No bookings yet"
                    description="Bookings will appear here as soon as customers make them."
                />
            );
        }

        return (
            <>
                <p aria-live="polite" className="mb-3 text-[13px] text-slate-500">
                    Showing {items.length} of {total} {total === 1 ? "booking" : "bookings"}
                </p>

                <div
                    aria-busy={query.isPlaceholderData}
                    className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}
                >
                    <AdminBookingsTable
                        bookings={items}
                        caption="Customer bookings"
                        renderActions={renderActions}
                        showSerialNumber
                        startIndex={(page - 1) * query.data.page_size}
                    />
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
            <div className="mb-6">
                <h1 className="text-3xl leading-tight font-bold">Bookings</h1>
                <p className="mt-1.5 text-sm text-slate-500">
                    Review customer bookings and move them through each stage.
                </p>
            </div>

            <AdminBookingFilterBar filters={filters} onChange={update} onClear={clearFilters} />

            {actionError && <Alert className="mb-4">{actionError}</Alert>}

            {renderList()}

            <BookingDetailsDialog booking={details} onClose={() => setDetails(null)} />

            <ConfirmDialog
                open={toCancel !== null}
                title="Cancel this booking?"
                confirmLabel="Cancel booking"
                cancelLabel="Keep booking"
                pending={updateStatus.isPending}
                error={cancelError}
                onConfirm={() => void confirmCancel()}
                onClose={closeCancelDialog}
            >
                {toCancel && (
                    <>
                        <p>
                            <span className="font-semibold">{toCancel.service.name}</span> for{" "}
                            {toCancel.user.full_name} on {formatDateTime(toCancel.scheduled_at)}.
                        </p>
                        <p className="text-slate-500">
                            The booking is currently {STATUS_LABEL[toCancel.status].toLowerCase()}.
                            Cancelling cannot be undone, and the customer will be notified by email.
                        </p>
                    </>
                )}
            </ConfirmDialog>
        </>
    );
}
