import Link from "next/link";

import { BookingStatusBadge } from "@/components/bookings/booking-status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ClockIcon, MapPinIcon } from "@/components/ui/icons";
import { formatDateTime } from "@/lib/datetime";
import { formatPrice } from "@/lib/format";
import type { Booking } from "@/lib/types";

export function BookingCard({
    booking,
    onCancel,
}: {
    booking: Booking;
    onCancel?: (booking: Booking) => void;
}) {
    const cancellationClosed =
        !booking.can_cancel && (booking.status === "PENDING" || booking.status === "CONFIRMED");

    return (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-0 flex-[1_1_260px]">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <h3 className="text-[17px] font-semibold">
                        <Link
                            href={`/services/${booking.service_id}`}
                            className="cursor-pointer hover:underline"
                        >
                            {booking.service.name}
                        </Link>
                    </h3>
                    <BookingStatusBadge status={booking.status} />
                </div>

                <p className="flex items-center gap-2 text-sm text-slate-600">
                    <ClockIcon />
                    {formatDateTime(booking.scheduled_at)}
                </p>
                <p className="mt-1.5 flex items-start gap-2 text-sm break-words text-slate-600">
                    <MapPinIcon className="mt-[3px]" />
                    {booking.address}
                </p>
                <p className="mt-1.5 text-xs text-slate-600">Booking #{booking.id}</p>
            </div>

            <div className="flex flex-col items-end gap-2">
                <p className="text-lg font-bold">{formatPrice(booking.total_price)}</p>

                {onCancel && booking.can_cancel && (
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onCancel(booking)}
                        aria-label={`Cancel booking #${booking.id} for ${booking.service.name}`}
                    >
                        Cancel
                    </Button>
                )}

                {onCancel && cancellationClosed && (
                    <p className="max-w-48 text-right text-xs text-slate-600">
                        Cancellation closes 2 hours before the start time.
                    </p>
                )}
            </div>
        </Card>
    );
}
