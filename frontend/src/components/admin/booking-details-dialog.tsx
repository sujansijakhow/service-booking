"use client";

import type { ReactNode } from "react";

import { BookingStatusBadge } from "@/components/bookings/booking-status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useAdminBooking } from "@/hooks/use-admin-bookings";
import { formatDateTime } from "@/lib/datetime";
import { formatDuration, formatPrice } from "@/lib/format";
import type { AdminBooking } from "@/lib/types";

function Detail({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {label}
            </dt>
            <dd className="mt-1 text-sm break-words whitespace-pre-line">{children}</dd>
        </div>
    );
}

function BookingDetails({ booking }: { booking: AdminBooking }) {
    const query = useAdminBooking(booking.id, booking);
    const data = query.data ?? booking;

    return (
        <div className="space-y-4">
            {query.isError && (
                <Alert>Could not refresh the details. Showing the last known information.</Alert>
            )}

            <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Service">
                    {data.service.name}
                    <span className="block text-slate-500">
                        {data.service.category} · {formatDuration(data.service.duration_minutes)}
                    </span>
                </Detail>
                <Detail label="Status">
                    <BookingStatusBadge status={data.status} />
                </Detail>
                <Detail label="Customer">
                    {data.user.full_name}
                    <span className="block text-slate-500">{data.user.email}</span>
                </Detail>
                <Detail label="Contact phone">
                    <a
                        href={`tel:${data.contact_phone}`}
                        className="text-indigo-600 hover:underline"
                    >
                        {data.contact_phone}
                    </a>
                </Detail>
                <Detail label="When">{formatDateTime(data.scheduled_at)}</Detail>
                <Detail label="Total">{formatPrice(data.total_price)}</Detail>
                <Detail label="Address">{data.address}</Detail>
                <Detail label="Notes">{data.notes ?? "None"}</Detail>
                <Detail label="Booked on">{formatDateTime(data.created_at)}</Detail>
                <Detail label="Booking number">#{data.id}</Detail>
            </dl>
        </div>
    );
}

export function BookingDetailsDialog({
    booking,
    onClose,
}: {
    booking: AdminBooking | null;
    onClose: () => void;
}) {
    return (
        <Modal open={booking !== null} onClose={onClose} title="Booking details" size="lg">
            {booking && (
                <>
                    <BookingDetails booking={booking} />
                    <div className="mt-6 flex justify-end">
                        <Button variant="secondary" onClick={onClose}>
                            Close
                        </Button>
                    </div>
                </>
            )}
        </Modal>
    );
}
