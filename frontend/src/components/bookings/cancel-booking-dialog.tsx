"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useCancelBooking } from "@/hooks/use-bookings";
import { getErrorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/datetime";
import type { Booking } from "@/lib/types";

export function CancelBookingDialog({
    booking,
    onClose,
}: {
    booking: Booking | null;
    onClose: () => void;
}) {
    const cancel = useCancelBooking();

    function handleClose() {
        cancel.reset();
        onClose();
    }

    function handleConfirm() {
        if (!booking) return;

        cancel.mutate(booking.id, { onSuccess: handleClose });
    }

    return (
        <Modal
            open={booking !== null}
            onClose={handleClose}
            title="Cancel this booking?"
            dismissible={!cancel.isPending}
        >
            {booking && (
                <div className="space-y-4">
                    <p className="text-sm text-slate-700">
                        <span className="font-semibold">{booking.service.name}</span> on{" "}
                        {formatDateTime(booking.scheduled_at)}
                    </p>
                    <p className="text-sm text-slate-600">
                        This cannot be undone. To book again you will need to make a new booking.
                    </p>

                    {cancel.isError && <Alert>{getErrorMessage(cancel.error)}</Alert>}

                    <div className="flex flex-wrap justify-end gap-3 pt-2">
                        <Button
                            variant="secondary"
                            onClick={handleClose}
                            disabled={cancel.isPending}
                        >
                            Keep booking
                        </Button>
                        <Button variant="danger" loading={cancel.isPending} onClick={handleConfirm}>
                            Cancel booking
                        </Button>
                    </div>
                </div>
            )}
        </Modal>
    );
}
