"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/states";
import { homePathFor } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

interface NavItem {
    href: string;
    label: string;
    exact?: boolean;
}

const servicesLink: NavItem = { href: "/services", label: "Services" };
const guestLinks: NavItem[] = [servicesLink, { href: "/login", label: "Login" }];

const customerLinks: NavItem[] = [
    servicesLink,
    { href: "/dashboard", label: "Dashboard" },
    { href: "/my-bookings", label: "My bookings" },
];

const adminLinks: NavItem[] = [
    { href: "/admin", label: "Dashboard", exact: true },
    { href: "/admin/services", label: "Services" },
    { href: "/admin/bookings", label: "Bookings" },
];

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
    const active = item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`);

    return (
        <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
                "py-2 text-sm font-medium transition-colors",
                active
                    ? "cursor-pointer text-indigo-600"
                    : "cursor-pointer text-slate-600 hover:text-slate-900",
            )}
        >
            {item.label}
        </Link>
    );
}

export function Navbar() {
    const { user, status, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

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
                        <NavLink key={item.href} item={item} pathname={pathname} />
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
                        <>
                            <span className="hidden max-w-40 truncate text-sm text-slate-500 sm:inline">
                                {user.full_name}
                            </span>
                            <Button variant="secondary" size="sm" onClick={handleLogout}>
                                Logout
                            </Button>
                        </>
                    )}
                </nav>
            </Container>
        </header>
    );
}
