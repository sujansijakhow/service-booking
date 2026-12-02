import { describe, expect, it } from "vitest";

import { serviceSchema } from "@/lib/validation/service";
import { issuesOf } from "@/test/zod";

const valid = {
    name: "Window Cleaning",
    category: "Cleaning",
    description: "",
    price: "1800",
    duration_minutes: "60",
    is_available: true,
};

describe("serviceSchema", () => {
    it("accepts a valid service", () => {
        expect(issuesOf(serviceSchema, valid)).toEqual([]);
    });

    it.each(["1800", "1800.5", "0.99"])("accepts the price %s", (price) => {
        expect(issuesOf(serviceSchema, { ...valid, price })).toEqual([]);
    });

    it.each(["abc", "-5", "10.999", "123456789", ""])("rejects the price %j", (price) => {
        expect(issuesOf(serviceSchema, { ...valid, price })).toEqual([
            "price: Enter a price such as 1500 or 1500.50",
        ]);
    });

    it.each(["0", "1441", "9999"])("rejects the duration %s", (duration) => {
        expect(issuesOf(serviceSchema, { ...valid, duration_minutes: duration })).toEqual([
            "duration_minutes: Duration must be between 1 and 1440 minutes",
        ]);
    });

    it("rejects a duration that is not whole minutes", () => {
        expect(issuesOf(serviceSchema, { ...valid, duration_minutes: "1.5" })).toEqual([
            "duration_minutes: Enter whole minutes, for example 90",
        ]);
    });

    it("requires a name and a category", () => {
        expect(issuesOf(serviceSchema, { ...valid, name: " ", category: "" })).toEqual([
            "name: Enter a service name",
            "category: Enter a category",
        ]);
    });
});
