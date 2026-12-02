import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
    formatDateTime,
    isDateInput,
    nepalDayStartIso,
    nepalInputToDate,
    toNepalInputValue,
    validateBookingTime,
} from "@/lib/datetime";

describe("Nepal time conversion", () => {
    it("reads a form value as Nepal time (UTC+5:45)", () => {
        expect(nepalInputToDate("2030-01-02T10:00").toISOString()).toBe("2030-01-02T04:15:00.000Z");
    });

    it("writes a date as a Nepal-time form value, including midnight", () => {
        expect(toNepalInputValue(new Date("2030-01-01T04:15:00Z"))).toBe("2030-01-01T10:00");
        expect(toNepalInputValue(new Date("2029-12-31T18:15:00Z"))).toBe("2030-01-01T00:00");
    });

    it("formats a timestamp for display in Nepal time", () => {
        expect(formatDateTime("2030-01-02T04:15:00Z")).toBe("Wed, 2 Jan 2030 · 10:00 AM");
        expect(formatDateTime("2030-01-01T18:15:00Z")).toBe("Wed, 2 Jan 2030 · 12:00 AM");
        expect(formatDateTime("not a date")).toBe("—");
    });
});

describe("date filters", () => {
    it.each(["2030-01-01", "2030-02-28", "2028-02-29"])("accepts %s", (value) => {
        expect(isDateInput(value)).toBe(true);
    });

    it.each(["2030-02-30", "1999-12-31", "2101-01-01", "2030-1-1", "abc", ""])(
        "rejects %j",
        (value) => {
            expect(isDateInput(value)).toBe(false);
        },
    );

    it("finds the start of a Nepal-time day, optionally shifted", () => {
        expect(nepalDayStartIso("2030-01-01")).toBe("2029-12-31T18:15:00.000Z");
        expect(nepalDayStartIso("2030-01-31", 1)).toBe("2030-01-31T18:15:00.000Z");
    });
});

describe("validateBookingTime", () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("accepts a time more than an hour ahead", () => {
        expect(validateBookingTime("2030-01-01T07:00")).toBeNull();
    });

    it.each([
        ["2029-12-31T10:00", "Choose a time at least 1 hour from now"],
        ["2030-01-01T06:30", "Choose a time at least 1 hour from now"],
        ["2031-06-01T10:00", "Bookings can be made up to a year ahead"],
        ["garbage", "Enter a valid date and time"],
    ])("rejects %s", (value, message) => {
        expect(validateBookingTime(value)).toBe(message);
    });
});
