import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BookingForm } from "@/components/bookings/booking-form";
import { ApiError } from "@/lib/api/errors";
import { makeService } from "@/test/factories";
import { renderWithQuery } from "@/test/utils";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const create = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api/bookings", () => ({ bookingsApi: { create } }));

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>, dateTime: string) {
    fireEvent.change(screen.getByLabelText("Date and time"), { target: { value: dateTime } });
    await user.type(screen.getByLabelText("Contact phone"), "+977 9812345678");
    await user.type(screen.getByLabelText("Service address"), "Baneshwor, Kathmandu");
    await user.click(screen.getByRole("button", { name: "Request booking" }));
}

describe("BookingForm", () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("asks for the required details before calling the API", async () => {
        const user = userEvent.setup();
        renderWithQuery(<BookingForm service={makeService({ id: 3 })} />);

        await user.click(screen.getByRole("button", { name: "Request booking" }));

        expect(await screen.findByText("Choose a date and time")).toBeInTheDocument();
        expect(screen.getByText(/Enter a valid phone number/)).toBeInTheDocument();
        expect(screen.getByText("Enter your full address")).toBeInTheDocument();
        expect(create).not.toHaveBeenCalled();
    });

    it("rejects a time that is too soon", async () => {
        const user = userEvent.setup();
        renderWithQuery(<BookingForm service={makeService({ id: 3 })} />);

        await fillAndSubmit(user, "2030-01-01T05:00");

        expect(
            await screen.findByText("Choose a time at least 1 hour from now"),
        ).toBeInTheDocument();
        expect(create).not.toHaveBeenCalled();
    });

    it("sends the Nepal-time choice as UTC and opens the booking list", async () => {
        create.mockResolvedValueOnce({ id: 9 });
        const user = userEvent.setup();
        renderWithQuery(<BookingForm service={makeService({ id: 3 })} />);

        await fillAndSubmit(user, "2030-01-02T10:00");

        await waitFor(() => {
            expect(create).toHaveBeenCalledTimes(1);
            expect(create.mock.calls[0][0]).toEqual({
                service_id: 3,
                scheduled_at: "2030-01-02T04:15:00.000Z",
                contact_phone: "+977 9812345678",
                address: "Baneshwor, Kathmandu",
                notes: null,
            });
        });
        await waitFor(() => expect(router.push).toHaveBeenCalledWith("/my-bookings?created=9"));
    });

    it("shows a duplicate booking under the date field", async () => {
        create.mockRejectedValueOnce(
            new ApiError(
                409,
                "duplicate_booking",
                "You already have a booking for this service at this time",
            ),
        );
        const user = userEvent.setup();
        renderWithQuery(<BookingForm service={makeService({ id: 3 })} />);

        await fillAndSubmit(user, "2030-01-02T10:00");

        expect(
            await screen.findByText("You already have a booking for this service at this time"),
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Date and time")).toBeInvalid();
        expect(router.push).not.toHaveBeenCalled();
    });
});
