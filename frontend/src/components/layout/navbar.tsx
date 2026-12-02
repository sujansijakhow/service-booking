"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/states";
import { homePathFor } from "@/lib/routes";
import { useAuth } from "@/providers/auth-provider";

interface NavItem {
    href: string;
    label: string;
    exact?: boolean;
}

const servicesLink: NavItem = { href: "/services", label: "Services" };
const guestLinks: NavItem[] = [servicesLink, { href: "/login", label: "Login" }];

const customerLinks: NavItem[] = [servicesLink, { href: "/dashboard", label: "Dashboard" }];

const adminLinks: NavItem[] = [
    { href: "/admin", label: "Dashboard", exact: true },
    { href: "/admin/services", label: "Services" },
    { href: "/admin/bookings", label: "Bookings" },
];

function ActiveNavLink({ item }: { item: NavItem }) {
    const pathname = usePathname();
    const active = item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`);

    return (
        <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
                active
                    ? "cursor-pointer py-2 text-sm font-semibold text-indigo-700"
                    : "cursor-pointer py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
            }
        >
            {item.label}
        </Link>
    );
}

function NavLink({ item }: { item: NavItem }) {
    return (
        <Suspense
            fallback={
                <Link
                    href={item.href}
                    className="cursor-pointer py-2 text-sm font-medium text-slate-600"
                >
                    {item.label}
                </Link>
            }
        >
            <ActiveNavLink item={item} />
        </Suspense>
    );
}

export function Navbar() {
    const { user, status, logout } = useAuth();
    const router = useRouter();
    const profileMenuRef = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        function handlePointerDown(event: PointerEvent) {
            if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
                profileMenuRef.current?.removeAttribute("open");
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && profileMenuRef.current?.open) {
                profileMenuRef.current.open = false;
                profileMenuRef.current.querySelector("summary")?.focus();
            }
        }

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const links =
        status === "unauthenticated"
            ? guestLinks
            : user?.role === "ADMIN"
              ? adminLinks
              : user
                ? customerLinks
                : [servicesLink];

    const logoHref = user ? homePathFor(user.role) : "/services";

    function handleLogout() {
        logout();
        router.replace("/login");
    }

    return (
        <header className="border-b border-slate-200 bg-white">
            <Container>
                <nav
                    aria-label="Main"
                    className="flex min-h-16 flex-wrap items-center gap-x-5 gap-y-1 py-2"
                >
                    <Link
                        href={logoHref}
                        className="mr-auto cursor-pointer text-lg font-bold text-indigo-600"
                    >
                        ServiceBook
                    </Link>

                    {links.map((item) => (
                        <NavLink key={item.href} item={item} />
                    ))}

                    {(status === "loading" || status === "error") && (
                        <Skeleton className="h-8 w-24" />
                    )}

                    {status === "unauthenticated" && (
                        <ButtonLink href="/register" size="sm">
                            Register
                        </ButtonLink>
                    )}

                    {user && (
                        <details ref={profileMenuRef} className="group relative">
                            <summary
                                aria-label={`Profile menu for ${user.full_name}`}
                                className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full p-1 pr-3 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-[#C7D2FE]"
                            >
                                <span
                                    aria-hidden="true"
                                    className="flex size-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white"
                                >
                                    {user.full_name.trim().charAt(0).toUpperCase()}
                                </span>
                                <span className="hidden max-w-40 truncate text-sm font-medium text-slate-700 sm:inline">
                                    {user.full_name}
                                </span>
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 20 20"
                                    fill="currentColor"
                                    className="size-4 text-slate-500 transition-transform group-open:rotate-180"
                                >
                                    <path
                                        fillRule="evenodd"
                                        d="M5.22 7.47a.75.75 0 0 1 1.06 0L10 11.19l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.53a.75.75 0 0 1 0-1.06Z"
                                        clipRule="evenodd"
                                    />
                                </svg>
                            </summary>
                            <div className="absolute top-full right-0 z-30 mt-2 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                                {user.role !== "ADMIN" && (
                                    <Link
                                        href="/my-bookings"
                                        className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                                    >
                                        <svg
                                            aria-hidden="true"
                                            viewBox="0 0 20 20"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            className="size-4 text-slate-500"
                                        >
                                            <rect x="3" y="4.5" width="14" height="13" rx="2" />
                                            <path d="M6.5 2.5v4M13.5 2.5v4M3 8.5h14" />
                                        </svg>
                                        My bookings
                                    </Link>
                                )}
                                {user.role !== "ADMIN" && (
                                    <div
                                        role="separator"
                                        className="my-1 border-t border-slate-200"
                                    />
                                )}
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    className="min-h-11 w-full justify-start gap-2 border-transparent px-3"
                                    onClick={handleLogout}
                                >
                                    <svg
                                        aria-hidden="true"
                                        viewBox="0 0 20 20"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        className="size-4 text-slate-500"
                                    >
                                        <path d="M8 3.5H4.5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1H8M11.5 6l4 4-4 4M7 10h8.5" />
                                    </svg>
                                    Logout
                                </Button>
                            </div>
                        </details>
                    )}
                </nav>
            </Container>
        </header>
    );
}
