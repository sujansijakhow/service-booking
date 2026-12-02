import type { ReactNode } from "react";

import { BookingStatusBadge } from "@/components/bookings/booking-status-badge";
import { Table, Td, Th } from "@/components/ui/table";
import { formatDateTime } from "@/lib/datetime";
import { formatPrice } from "@/lib/format";
import type { AdminBooking } from "@/lib/types";

export function AdminBookingsTable({
    bookings,
    caption,
    renderActions,
    showSerialNumber = false,
    startIndex = 0,
}: {
    bookings: AdminBooking[];
    caption: string;
    renderActions?: (booking: AdminBooking) => ReactNode;
    showSerialNumber?: boolean;
    startIndex?: number;
}) {
    return (
        <Table caption={caption}>
            <thead>
                <tr>
                    {showSerialNumber && <Th className="w-16">S.N</Th>}
                    <Th>Booking</Th>
                    <Th>Customer</Th>
                    <Th>When</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Total</Th>
                    {renderActions && <Th className="text-right">Actions</Th>}
                </tr>
            </thead>
            <tbody>
                {bookings.map((booking, index) => (
                    <tr key={booking.id}>
                        {showSerialNumber && <Td>{startIndex + index + 1}</Td>}
                        <Td>
                            <p className="font-semibold">{booking.service.name}</p>
                            <p className="mt-0.5 text-[13px] text-slate-600">
                                #{booking.id} · {booking.service.category}
                            </p>
                        </Td>
                        <Td>
                            <p className="font-medium">{booking.user.full_name}</p>
                            <p className="mt-0.5 text-[13px] break-all text-slate-600">
                                {booking.user.email}
                            </p>
                        </Td>
                        <Td className="whitespace-nowrap">
                            {formatDateTime(booking.scheduled_at)}
                        </Td>
                        <Td>
                            <BookingStatusBadge status={booking.status} />
                        </Td>
                        <Td className="text-right font-semibold whitespace-nowrap">
                            {formatPrice(booking.total_price)}
                        </Td>
                        {renderActions && <Td className="text-right">{renderActions(booking)}</Td>}
                    </tr>
                ))}
            </tbody>
        </Table>
    );
}
