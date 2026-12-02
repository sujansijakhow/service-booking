import { describe, expect, it } from "vitest";

import { parseAdminBookingFilters, toAdminBookingApiParams } from "@/lib/admin-booking-filters";

describe("parseAdminBookingFilters", () => {
    it("reads valid values", () => {
        expect(
            parseAdminBookingFilters(
                new URLSearchParams("status=PENDING&from=2030-01-01&to=2030-01-31&page=2"),
            ),
        ).toEqual({ page: 2, status: "PENDING", from: "2030-01-01", to: "2030-01-31" });
    });

    it("drops invalid values", () => {
        expect(
            parseAdminBookingFilters(
                new URLSearchParams("status=SHIPPED&from=2030-02-30&to=nope&page=-1"),
            ),
        ).toEqual({ page: 1, status: null, from: "", to: "" });
    });

    it("drops an end date that is before the start date", () => {
        const filters = parseAdminBookingFilters(
            new URLSearchParams("from=2030-02-01&to=2030-01-01"),
        );

        expect(filters.from).toBe("2030-02-01");
        expect(filters.to).toBe("");
    });
});

describe("toAdminBookingApiParams", () => {
    it("sends Nepal-time day boundaries, with the end date inclusive", () => {
        const params = toAdminBookingApiParams({
            page: 1,
            status: null,
            from: "2030-01-01",
            to: "2030-01-31",
        });

        expect(params.date_from).toBe("2029-12-31T18:15:00.000Z");
        expect(params.date_to).toBe("2030-01-31T18:15:00.000Z");
    });

    it("leaves unset filters out", () => {
        const params = toAdminBookingApiParams({ page: 1, status: null, from: "", to: "" });

        expect(params.status).toBeUndefined();
        expect(params.date_from).toBeUndefined();
        expect(params.date_to).toBeUndefined();
    });
});
