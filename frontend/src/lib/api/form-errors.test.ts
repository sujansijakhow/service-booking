import type { UseFormSetError } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";
import { applyServerError } from "@/lib/api/form-errors";

type Values = { email: string; password: string };

const options = {
    formFields: ["email", "password"] as const,
    codes: { email_taken: "email" } as const,
};

function setup() {
    const setError = vi.fn<UseFormSetError<Values>>();
    const apply = (error: unknown) => applyServerError<Values>(error, setError, options);

    return { setError, apply };
}

describe("applyServerError", () => {
    it("returns a generic message for errors that are not from the API", () => {
        const { apply } = setup();

        expect(apply(new Error("boom"))).toBe("Something went wrong. Please try again.");
    });

    it("attaches a coded error to its field", () => {
        const { setError, apply } = setup();

        const result = apply(new ApiError(409, "email_taken", "Email already used"));

        expect(setError).toHaveBeenCalledWith("email", {
            type: "server",
            message: "Email already used",
        });
        expect(result).toBeNull();
    });

    it("attaches field issues and reports the ones with no matching field", () => {
        const { setError, apply } = setup();

        const result = apply(
            new ApiError(422, "validation_error", "Invalid", [
                { field: "password", message: "Too short" },
                { field: "nickname", message: "Not allowed" },
            ]),
        );

        expect(setError).toHaveBeenCalledWith("password", { type: "server", message: "Too short" });
        expect(result).toBe("Not allowed");
    });

    it("falls back to the error message when it cannot be placed on a field", () => {
        const { setError, apply } = setup();

        expect(apply(new ApiError(401, "invalid_credentials", "Incorrect email or password"))).toBe(
            "Incorrect email or password",
        );
        expect(setError).not.toHaveBeenCalled();
    });
});
