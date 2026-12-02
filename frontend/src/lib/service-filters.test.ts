import { describe, expect, it } from "vitest";

import {
    MAX_PAGE,
    PAGE_SIZE,
    hasActiveFilters,
    parseFilters,
    toApiParams,
    toSearchParams,
} from "@/lib/service-filters";

describe("parseFilters", () => {
    it("returns defaults for an empty URL", () => {
        expect(parseFilters(new URLSearchParams())).toEqual({
            page: 1,
            search: "",
            category: "",
            minPrice: "",
            maxPrice: "",
            availableOnly: false,
            sort: "name",
        });
    });

    it("ignores invalid values from a hand-edited URL", () => {
        const filters = parseFilters(
            new URLSearchParams("page=abc&sort=hack&min_price=-5&max_price=1e3&available=yes"),
        );

        expect(filters.page).toBe(1);
        expect(filters.sort).toBe("name");
        expect(filters.minPrice).toBe("");
        expect(filters.maxPrice).toBe("");
        expect(filters.availableOnly).toBe(false);
    });

    it("limits absurd page numbers and overlong text", () => {
        const filters = parseFilters(
            new URLSearchParams({ page: "999999999", search: "x".repeat(500) }),
        );

        expect(filters.page).toBe(MAX_PAGE);
        expect(filters.search).toHaveLength(100);
    });

    it("reads valid values", () => {
        const filters = parseFilters(
            new URLSearchParams(
                "search=clean&category=Cleaning&min_price=100&max_price=2500.50&available=true&sort=price-desc&page=3",
            ),
        );

        expect(filters).toEqual({
            page: 3,
            search: "clean",
            category: "Cleaning",
            minPrice: "100",
            maxPrice: "2500.50",
            availableOnly: true,
            sort: "price-desc",
        });
    });
});

describe("toSearchParams", () => {
    it("leaves defaults out, so URLs stay short", () => {
        expect(toSearchParams(parseFilters(new URLSearchParams())).toString()).toBe("");
    });

    it("round-trips every filter", () => {
        const original = new URLSearchParams(
            "search=clean&category=Cleaning&min_price=100&max_price=900&available=true&sort=newest&page=2",
        );

        const roundTripped = toSearchParams(parseFilters(original));

        expect(Object.fromEntries(roundTripped)).toEqual(Object.fromEntries(original));
    });
});

describe("toApiParams", () => {
    it("maps the sort option and drops empty filters", () => {
        const params = toApiParams(parseFilters(new URLSearchParams("sort=price-desc&page=2")));

        expect(params).toEqual({
            page: 2,
            page_size: PAGE_SIZE,
            search: undefined,
            category: undefined,
            min_price: undefined,
            max_price: undefined,
            is_available: undefined,
            sort_by: "price",
            order: "desc",
        });
    });

    it("only sends is_available when the box is ticked", () => {
        expect(toApiParams(parseFilters(new URLSearchParams("available=true"))).is_available).toBe(
            true,
        );
    });
});

describe("hasActiveFilters", () => {
    it("ignores sorting and paging", () => {
        expect(hasActiveFilters(parseFilters(new URLSearchParams("sort=newest&page=4")))).toBe(
            false,
        );
        expect(hasActiveFilters(parseFilters(new URLSearchParams("search=a")))).toBe(true);
    });
});
