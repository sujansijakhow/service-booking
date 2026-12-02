import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Navbar } from "@/components/layout/navbar";
import type { UserRole } from "@/lib/types";
import { makeUser } from "@/test/factories";

const auth = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));
const logout = vi.hoisted(() => vi.fn());

vi.mock("@/providers/auth-provider", () => ({ useAuth: () => auth.current }));
vi.mock("next/navigation", () => ({
    useRouter: () => router,
    usePathname: () => "/services",
}));

function signedInAs(role: UserRole) {
    auth.current = {
        user: makeUser({ role, full_name: "Test Person" }),
        status: "authenticated",
        logout,
    };
}

describe("Navbar", () => {
    it("shows login and register to guests", () => {
        auth.current = { user: null, status: "unauthenticated", logout };
        render(<Navbar />);

        expect(screen.getByRole("link", { name: "Services" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
    });

    it("shows the customer's pages, name and logout", () => {
        signedInAs("CUSTOMER");
        render(<Navbar />);

        expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "My bookings" })).toBeInTheDocument();
        expect(screen.getByText("Test Person")).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: "ServiceBook" })).toHaveAttribute(
            "href",
            "/dashboard",
        );
    });

    it("gives admins the admin pages and no customer pages", () => {
        signedInAs("ADMIN");
        render(<Navbar />);

        expect(screen.getByRole("link", { name: "Bookings" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "My bookings" })).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: "ServiceBook" })).toHaveAttribute("href", "/admin");
    });

    it("shows neither guest nor user links while the session is being checked", () => {
        auth.current = { user: null, status: "loading", logout };
        render(<Navbar />);

        expect(screen.getByRole("link", { name: "Services" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Register" })).not.toBeInTheDocument();
    });

    it("marks the current page", () => {
        signedInAs("CUSTOMER");
        render(<Navbar />);

        expect(screen.getByRole("link", { name: "Services" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    });

    it("logs out and goes to the login page", async () => {
        signedInAs("CUSTOMER");
        render(<Navbar />);

        await userEvent.click(screen.getByRole("button", { name: "Logout" }));

        expect(logout).toHaveBeenCalledTimes(1);
        expect(router.replace).toHaveBeenCalledWith("/login");
    });
});
