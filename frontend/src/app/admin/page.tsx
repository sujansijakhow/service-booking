import type { Metadata } from "next";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { title: "Admin dashboard" };
export const instant = false;

export default function AdminPage() {
    return (
        <Container className="pt-8 pb-12">
            <AdminDashboard />
        </Container>
    );
}
