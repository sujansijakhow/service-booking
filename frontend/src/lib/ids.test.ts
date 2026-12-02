import { describe, expect, it } from "vitest";

import { parseId } from "@/lib/ids";

describe("parseId", () => {
    it.each([
        ["1", 1],
        ["42", 42],
        ["2147483647", 2147483647],
    ])("accepts %s", (value, expected) => {
        expect(parseId(value)).toBe(expected);
    });

    it.each(["0", "-1", "abc", "1.5", "2147483648", "99999999999", "", " 1", null, undefined])(
        "rejects %j",
        (value) => {
            expect(parseId(value)).toBeNull();
        },
    );
});
