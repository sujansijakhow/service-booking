import type { UserRole } from "@/lib/types";

export function homePathFor(role: UserRole): string {
    return role === "ADMIN" ? "/admin" : "/dashboard";
}

const AUTH_PAGES = ["/login", "/register"];

export function safeNextPath(next: string | null | undefined): string | null {
    if (!next) return null;
    if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
    if (/[\u0000-\u001f]/.test(next)) return null;
    if (AUTH_PAGES.some((page) => next === page || next.startsWith(`${page}?`))) return null;

    return next;
}
