import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema } from "@/lib/validation/auth";
import { issuesOf } from "@/test/zod";

const validRegistration = {
    full_name: "Jane Doe",
    email: "jane@example.com",
    password: "Password123",
    confirm_password: "Password123",
};

describe("loginSchema", () => {
    it("accepts valid credentials and trims the email", () => {
        const result = loginSchema.parse({ email: "  jane@example.com ", password: "x" });

        expect(result.email).toBe("jane@example.com");
    });

    it("explains what is missing", () => {
        expect(issuesOf(loginSchema, { email: "", password: "" })).toEqual([
            "email: Email is required",
            "password: Password is required",
        ]);
    });

    it("rejects a malformed email", () => {
        expect(issuesOf(loginSchema, { email: "jane", password: "x" })).toEqual([
            "email: Enter a valid email address",
        ]);
    });
});

describe("registerSchema", () => {
    it("accepts a valid registration", () => {
        expect(issuesOf(registerSchema, validRegistration)).toEqual([]);
    });

    it.each([
        ["short1", "password: Use at least 8 characters"],
        ["abcdefgh", "password: Include at least one number"],
        ["12345678", "password: Include at least one letter"],
    ])("rejects the password %s", (password, message) => {
        const issues = issuesOf(registerSchema, {
            ...validRegistration,
            password,
            confirm_password: password,
        });

        expect(issues).toContain(message);
    });

    it("requires the two passwords to match", () => {
        expect(
            issuesOf(registerSchema, { ...validRegistration, confirm_password: "Different123" }),
        ).toEqual(["confirm_password: Passwords do not match"]);
    });

    it("requires a real name", () => {
        expect(issuesOf(registerSchema, { ...validRegistration, full_name: " A " })).toEqual([
            "full_name: Enter your full name",
        ]);
    });
});
