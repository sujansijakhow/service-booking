import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminBookings } from "@/components/admin/admin-bookings";
import { Container } from "@/components/ui/container";
import { TableSkeleton } from "@/components/ui/table";

export const metadata: Metadata = { title: "Manage bookings" };
export const instant = false;

export default function AdminBookingsPage() {
    return (
        <Container className="pt-8 pb-12">
            <Suspense fallback={<TableSkeleton />}>
                <AdminBookings />
            </Suspense>
        </Container>
    );
}
