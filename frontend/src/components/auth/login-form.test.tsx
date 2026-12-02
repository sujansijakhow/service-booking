import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/components/auth/login-form";
import { ApiError } from "@/lib/api/errors";

const login = vi.hoisted(() => vi.fn());

vi.mock("@/providers/auth-provider", () => ({
    useAuth: () => ({ login }),
}));

describe("LoginForm", () => {
    it("shows validation messages without calling the API", async () => {
        const user = userEvent.setup();
        render(<LoginForm />);

        await user.click(screen.getByRole("button", { name: "Log in" }));

        expect(await screen.findByText("Email is required")).toBeInTheDocument();
        expect(screen.getByText("Password is required")).toBeInTheDocument();
        expect(login).not.toHaveBeenCalled();
    });

    it("submits the email and password", async () => {
        login.mockResolvedValueOnce({});
        const user = userEvent.setup();
        render(<LoginForm />);

        await user.type(screen.getByLabelText("Email"), "jane@example.com");
        await user.type(screen.getByLabelText("Password"), "Password123");
        await user.click(screen.getByRole("button", { name: "Log in" }));

        await waitFor(() =>
            expect(login).toHaveBeenCalledWith({
                email: "jane@example.com",
                password: "Password123",
            }),
        );
    });

    it("shows the server's message when the login is rejected", async () => {
        login.mockRejectedValueOnce(
            new ApiError(401, "invalid_credentials", "Incorrect email or password"),
        );
        const user = userEvent.setup();
        render(<LoginForm />);

        await user.type(screen.getByLabelText("Email"), "jane@example.com");
        await user.type(screen.getByLabelText("Password"), "WrongPassword1");
        await user.click(screen.getByRole("button", { name: "Log in" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password");
    });
});
