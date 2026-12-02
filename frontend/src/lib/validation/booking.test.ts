import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bookingSchema } from "@/lib/validation/booking";
import { issuesOf } from "@/test/zod";

const valid = {
    scheduled_at: "2030-01-02T10:00",
    contact_phone: "+977 9812345678",
    address: "Baneshwor, Kathmandu",
    notes: "",
};

describe("bookingSchema", () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("accepts a valid booking, with or without notes", () => {
        expect(issuesOf(bookingSchema, valid)).toEqual([]);
        expect(issuesOf(bookingSchema, { ...valid, notes: "Side gate" })).toEqual([]);
    });

    it("asks for a date when none is chosen", () => {
        expect(issuesOf(bookingSchema, { ...valid, scheduled_at: "" })[0]).toBe(
            "scheduled_at: Choose a date and time",
        );
    });

    it("rejects times that are too soon", () => {
        expect(issuesOf(bookingSchema, { ...valid, scheduled_at: "2030-01-01T05:00" })).toEqual([
            "scheduled_at: Choose a time at least 1 hour from now",
        ]);
    });

    it.each(["abc", "12", "+", "98-", "9812345678901234567890"])(
        "rejects the phone number %s",
        (phone) => {
            expect(issuesOf(bookingSchema, { ...valid, contact_phone: phone })).toHaveLength(1);
        },
    );

    it("limits the address and notes", () => {
        expect(issuesOf(bookingSchema, { ...valid, address: "abc" })).toEqual([
            "address: Enter your full address",
        ]);
        expect(issuesOf(bookingSchema, { ...valid, notes: "x".repeat(1001) })).toEqual([
            "notes: Notes must be 1000 characters or fewer",
        ]);
    });
});
