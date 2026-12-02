import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GuestOnly, RequireAuth } from "@/components/layout/auth-guards";
import type { UserRole } from "@/lib/types";
import { makeUser } from "@/test/factories";

const auth = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));
const retry = vi.hoisted(() => vi.fn());

vi.mock("@/providers/auth-provider", () => ({ useAuth: () => auth.current }));
vi.mock("next/navigation", () => ({
    useRouter: () => router,
    usePathname: () => "/admin/bookings",
}));

function signedInAs(role: UserRole) {
    auth.current = { user: makeUser({ role }), status: "authenticated", retry };
}

afterEach(() => {
    window.history.pushState({}, "", "/");
});

describe("RequireAuth", () => {
    it("sends guests to the login page and remembers where they were going", async () => {
        window.history.pushState({}, "", "/admin/bookings");
        auth.current = { user: null, status: "unauthenticated", retry };
        render(
            <RequireAuth role="ADMIN">
                <p>secret page</p>
            </RequireAuth>,
        );

        await waitFor(() =>
            expect(router.replace).toHaveBeenCalledWith("/login?next=%2Fadmin%2Fbookings"),
        );
        expect(screen.queryByText("secret page")).not.toBeInTheDocument();
    });

    it("sends the wrong role to its own home page without showing the page", async () => {
        signedInAs("CUSTOMER");
        render(
            <RequireAuth role="ADMIN">
                <p>secret page</p>
            </RequireAuth>,
        );

        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"));
        expect(screen.queryByText("secret page")).not.toBeInTheDocument();
    });

    it("shows the page to the right role", () => {
        signedInAs("ADMIN");
        render(
            <RequireAuth role="ADMIN">
                <p>secret page</p>
            </RequireAuth>,
        );

        expect(screen.getByText("secret page")).toBeInTheDocument();
        expect(router.replace).not.toHaveBeenCalled();
    });

    it("waits while the session is being checked", () => {
        auth.current = { user: null, status: "loading", retry };
        render(
            <RequireAuth>
                <p>secret page</p>
            </RequireAuth>,
        );

        expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
        expect(router.replace).not.toHaveBeenCalled();
    });

    it("lets the user retry when the session check failed", async () => {
        auth.current = { user: null, status: "error", retry };
        render(
            <RequireAuth>
                <p>secret page</p>
            </RequireAuth>,
        );

        await userEvent.click(screen.getByRole("button", { name: "Try again" }));

        expect(retry).toHaveBeenCalledTimes(1);
        expect(screen.queryByText("secret page")).not.toBeInTheDocument();
    });
});

describe("GuestOnly", () => {
    it("shows the page to guests", () => {
        auth.current = { user: null, status: "unauthenticated" };
        render(
            <GuestOnly>
                <p>login form</p>
            </GuestOnly>,
        );

        expect(screen.getByText("login form")).toBeInTheDocument();
        expect(router.replace).not.toHaveBeenCalled();
    });

    it("sends a signed-in user to the page they were heading to", async () => {
        window.history.pushState({}, "", "/login?next=%2Fmy-bookings");
        signedInAs("CUSTOMER");
        render(
            <GuestOnly>
                <p>login form</p>
            </GuestOnly>,
        );

        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/my-bookings"));
    });

    it("ignores a next link that points to another site", async () => {
        window.history.pushState({}, "", "/login?next=%2F%2Fevil.com");
        signedInAs("CUSTOMER");
        render(
            <GuestOnly>
                <p>login form</p>
            </GuestOnly>,
        );

        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"));
    });

    it("sends a signed-in admin to the admin area by default", async () => {
        signedInAs("ADMIN");
        render(
            <GuestOnly>
                <p>login form</p>
            </GuestOnly>,
        );

        await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/admin"));
    });
});
