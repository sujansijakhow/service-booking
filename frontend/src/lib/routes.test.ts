import { describe, expect, it } from "vitest";

import { homePathFor, safeNextPath } from "@/lib/routes";

describe("safeNextPath", () => {
    it.each(["/my-bookings", "/services/3/book", "/admin/bookings?status=PENDING"])(
        "accepts the same-site path %s",
        (path) => {
            expect(safeNextPath(path)).toBe(path);
        },
    );

    const rejected: (string | null | undefined)[] = [
        null,
        undefined,
        "",
        "my-bookings",
        "https://evil.com",
        "//evil.com",
        "/\\evil.com",
        "/\t/evil.com",
        "/login",
        "/register?next=/x",
    ];

    it.each(rejected)("rejects %j", (value) => {
        expect(safeNextPath(value)).toBeNull();
    });
});

describe("homePathFor", () => {
    it("sends admins to the admin area and customers to their dashboard", () => {
        expect(homePathFor("ADMIN")).toBe("/admin");
        expect(homePathFor("CUSTOMER")).toBe("/dashboard");
    });
});
