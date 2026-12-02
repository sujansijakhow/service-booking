import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BookingCard } from "@/components/bookings/booking-card";
import { makeBooking } from "@/test/factories";

const cancelName = "Cancel booking #5 for Home Deep Cleaning";

describe("BookingCard", () => {
    it("shows the booking details in Nepal time", () => {
        render(<BookingCard booking={makeBooking()} />);

        expect(screen.getByRole("heading", { name: "Home Deep Cleaning" })).toBeInTheDocument();
        expect(screen.getByText("Pending")).toBeInTheDocument();
        expect(screen.getByText("Wed, 2 Jan 2030 · 10:00 AM")).toBeInTheDocument();
        expect(screen.getByText("Baneshwor, Kathmandu")).toBeInTheDocument();
        expect(screen.getByText("Rs. 3,500")).toBeInTheDocument();
        expect(screen.getByText("Booking #5")).toBeInTheDocument();
    });

    it("offers cancellation only when the backend says it is allowed", async () => {
        const onCancel = vi.fn();
        const booking = makeBooking();
        render(<BookingCard booking={booking} onCancel={onCancel} />);

        await userEvent.click(screen.getByRole("button", { name: cancelName }));

        expect(onCancel).toHaveBeenCalledWith(booking);
    });

    it("explains when the cancellation window has closed", () => {
        render(<BookingCard booking={makeBooking({ can_cancel: false })} onCancel={vi.fn()} />);

        expect(screen.queryByRole("button", { name: cancelName })).not.toBeInTheDocument();
        expect(screen.getByText(/Cancellation closes 2 hours before/)).toBeInTheDocument();
    });

    it("shows no cancel option or hint once work has started", () => {
        render(
            <BookingCard
                booking={makeBooking({ status: "IN_PROGRESS", can_cancel: false })}
                onCancel={vi.fn()}
            />,
        );

        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(screen.queryByText(/Cancellation closes/)).not.toBeInTheDocument();
    });

    it("is read-only without an onCancel handler", () => {
        render(<BookingCard booking={makeBooking()} />);

        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
});
