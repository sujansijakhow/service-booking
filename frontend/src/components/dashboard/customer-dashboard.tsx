"use client";

import Link from "next/link";

import { BookingCard } from "@/components/bookings/booking-card";
import { BookingsSkeleton } from "@/components/bookings/bookings-skeleton";
import { ButtonLink } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useBookings } from "@/hooks/use-bookings";
import { getErrorMessage } from "@/lib/api/errors";
import { useAuth } from "@/providers/auth-provider";

export function CustomerDashboard() {
    const { user } = useAuth();
    const recent = useBookings({ page: 1, page_size: 5, sort_by: "created_at", order: "desc" });
    const pending = useBookings({ page: 1, page_size: 1, status: "PENDING" });
    const completed = useBookings({ page: 1, page_size: 1, status: "COMPLETED" });
    const firstName = user?.full_name.trim().split(/\s+/)[0] ?? "";

    function renderRecent() {
        if (recent.isPending) return <BookingsSkeleton />;

        if (recent.isError) {
            return (
                <ErrorState
                    message={getErrorMessage(recent.error)}
                    onRetry={() => void recent.refetch()}
                />
            );
        }

        if (recent.data.items.length === 0) {
            return (
                <EmptyState
                    title="You have no bookings yet"
                    description="Pick a service and book a time that suits you."
                    action={<ButtonLink href="/services">Browse services</ButtonLink>}
                />
            );
        }

        return (
            <div className="flex flex-col gap-3">
                {recent.data.items.map((booking) => (
                    <BookingCard key={booking.id} booking={booking} />
                ))}
            </div>
        );
    }

    return (
        <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl leading-tight font-bold">Welcome back, {firstName}</h1>
                    <p className="mt-1.5 text-sm text-slate-600">
                        Here is what is happening with your bookings.
                    </p>
                </div>
                <ButtonLink href="/services">Book a service</ButtonLink>
            </div>

            <div className="mb-8 flex flex-wrap gap-4">
                <StatCard
                    label="Total bookings"
                    value={recent.data?.total}
                    hint="All bookings you have made"
                    loading={recent.isPending}
                />
                <StatCard
                    label="Awaiting confirmation"
                    value={pending.data?.total}
                    hint="Waiting for the team"
                    loading={pending.isPending}
                />
                <StatCard
                    label="Completed"
                    value={completed.data?.total}
                    hint="Services finished"
                    loading={completed.isPending}
                />
            </div>

            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Recent bookings</h2>
                <Link
                    href="/my-bookings"
                    className="cursor-pointer text-sm font-medium text-indigo-700 hover:underline"
                >
                    View all →
                </Link>
            </div>

            {renderRecent()}
        </>
    );
}
