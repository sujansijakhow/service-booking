import { describe, expect, it } from "vitest";

import { durationChip, formatDuration, formatPrice } from "@/lib/format";

describe("formatPrice", () => {
    it.each([
        ["3500.00", "Rs. 3,500"],
        ["1500.50", "Rs. 1,500.50"],
        ["100000", "Rs. 1,00,000"],
        ["0", "Rs. 0"],
    ])("formats %s as %s", (price, expected) => {
        expect(formatPrice(price)).toBe(expected);
    });
});

describe("formatDuration", () => {
    it.each([
        [45, "45 min"],
        [60, "1 hr"],
        [120, "2 hrs"],
        [90, "1 hr 30 min"],
    ])("formats %i minutes as %s", (minutes, expected) => {
        expect(formatDuration(minutes)).toBe(expected);
    });
});

describe("durationChip", () => {
    it.each([
        [30, { value: "30", unit: "MIN" }],
        [60, { value: "1", unit: "HR" }],
        [90, { value: "1.5", unit: "HRS" }],
        [240, { value: "4", unit: "HRS" }],
    ])("shows %i minutes as a chip", (minutes, expected) => {
        expect(durationChip(minutes)).toEqual(expected);
    });
});
