"use client";

import Link from "next/link";

import { AdminBookingsTable } from "@/components/admin/admin-bookings-table";
import { ButtonLink } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { TableSkeleton } from "@/components/ui/table";
import { useAdminBookings } from "@/hooks/use-admin-bookings";
import { getErrorMessage } from "@/lib/api/errors";

export function AdminDashboard() {
    const total = useAdminBookings({ page: 1, page_size: 1 });
    const inProgress = useAdminBookings({ page: 1, page_size: 1, status: "IN_PROGRESS" });
    const completed = useAdminBookings({ page: 1, page_size: 1, status: "COMPLETED" });
    const queue = useAdminBookings({
        page: 1,
        page_size: 5,
        status: "PENDING",
        sort_by: "scheduled_at",
        order: "asc",
    });

    function renderQueue() {
        if (queue.isPending) return <TableSkeleton rows={3} />;

        if (queue.isError) {
            return (
                <ErrorState
                    message={getErrorMessage(queue.error)}
                    onRetry={() => void queue.refetch()}
                />
            );
        }

        if (queue.data.items.length === 0) {
            return (
                <EmptyState
                    title="All caught up"
                    description="No bookings are waiting for confirmation."
                />
            );
        }

        return (
            <AdminBookingsTable
                bookings={queue.data.items}
                caption="Bookings waiting for confirmation"
            />
        );
    }

    return (
        <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-3xl leading-tight font-bold">Admin dashboard</h1>
                    <p className="mt-1.5 text-sm text-slate-600">
                        Overview of bookings and services.
                    </p>
                </div>
                <ButtonLink href="/admin/services">Manage services</ButtonLink>
            </div>

            <div className="mb-8 flex flex-wrap gap-4">
                <StatCard
                    label="Total bookings"
                    value={total.data?.total}
                    hint="All bookings made"
                    loading={total.isPending}
                />
                <StatCard
                    label="Pending"
                    value={queue.data?.total}
                    hint="Waiting for confirmation"
                    loading={queue.isPending}
                />
                <StatCard
                    label="In progress"
                    value={inProgress.data?.total}
                    hint="Currently being worked on"
                    loading={inProgress.isPending}
                />
                <StatCard
                    label="Completed"
                    value={completed.data?.total}
                    hint="Services finished"
                    loading={completed.isPending}
                />
            </div>

            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Needs your attention</h2>
                <Link
                    href="/admin/bookings?status=PENDING"
                    className="cursor-pointer text-sm font-medium text-indigo-700 hover:underline"
                >
                    View all pending →
                </Link>
            </div>

            {renderQueue()}
        </>
    );
}
