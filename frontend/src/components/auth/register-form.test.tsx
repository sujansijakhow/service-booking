import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RegisterForm } from "@/components/auth/register-form";
import { ApiError } from "@/lib/api/errors";

const registerUser = vi.hoisted(() => vi.fn());

vi.mock("@/providers/auth-provider", () => ({
    useAuth: () => ({ register: registerUser }),
}));

async function fillForm(
    user: ReturnType<typeof userEvent.setup>,
    overrides: { password?: string; confirm?: string } = {},
) {
    const password = overrides.password ?? "Password123";

    await user.type(screen.getByLabelText("Full name"), "Jane Doe");
    await user.type(screen.getByLabelText("Email"), "jane@example.com");
    await user.type(screen.getByLabelText("Password"), password);
    await user.type(screen.getByLabelText("Confirm password"), overrides.confirm ?? password);
    await user.click(screen.getByRole("button", { name: "Create account" }));
}

describe("RegisterForm", () => {
    it("registers without sending the password confirmation", async () => {
        registerUser.mockResolvedValueOnce({});
        const user = userEvent.setup();
        render(<RegisterForm />);

        await fillForm(user);

        await waitFor(() =>
            expect(registerUser).toHaveBeenCalledWith({
                full_name: "Jane Doe",
                email: "jane@example.com",
                password: "Password123",
            }),
        );
    });

    it("explains a weak password before calling the API", async () => {
        const user = userEvent.setup();
        render(<RegisterForm />);

        await fillForm(user, { password: "abcdefgh", confirm: "abcdefgh" });
        expect(await screen.findByText("Include at least one number")).toBeInTheDocument();
        expect(registerUser).not.toHaveBeenCalled();
    });

    it("flags mismatching passwords", async () => {
        const user = userEvent.setup();
        render(<RegisterForm />);

        await fillForm(user, { confirm: "Different123" });

        expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
        expect(registerUser).not.toHaveBeenCalled();
    });

    it("shows a taken email under the email field", async () => {
        registerUser.mockRejectedValueOnce(
            new ApiError(409, "email_taken", "A user with this email already exists"),
        );
        const user = userEvent.setup();
        render(<RegisterForm />);

        await fillForm(user);

        expect(
            await screen.findByText("A user with this email already exists"),
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Email")).toBeInvalid();
    });
});
