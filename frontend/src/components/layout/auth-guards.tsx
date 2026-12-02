"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { ErrorState, LoadingState } from "@/components/ui/states";
import { homePathFor, safeNextPath } from "@/lib/routes";
import type { UserRole } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";

export function RequireAuth({ role, children }: { role?: UserRole; children: ReactNode }) {
    const { user, status, retry } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    const wrongRole = status === "authenticated" && role !== undefined && user?.role !== role;

    useEffect(() => {
        if (status === "unauthenticated") {
            router.replace(`/login?next=${encodeURIComponent(pathname)}`);
        } else if (wrongRole && user) {
            router.replace(homePathFor(user.role));
        }
    }, [status, wrongRole, user, pathname, router]);

    if (status === "error") {
        return (
            <div className="mx-auto max-w-md px-4 py-16">
                <ErrorState
                    message="We could not check your session. Check your connection and try again."
                    onRetry={retry}
                />
            </div>
        );
    }

    if (status !== "authenticated" || wrongRole) {
        return <LoadingState label="Checking your session…" />;
    }

    return children;
}

export function GuestOnly({ children }: { children: ReactNode }) {
    const { user, status } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (status !== "authenticated" || !user) return;

        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(safeNextPath(next) ?? homePathFor(user.role));
    }, [status, user, router]);

    if (status === "authenticated") return <LoadingState label="Redirecting…" />;

    return children;
}
