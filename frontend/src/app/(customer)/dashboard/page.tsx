import type { Metadata } from "next";

import { CustomerDashboard } from "@/components/dashboard/customer-dashboard";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default function DashboardPage() {
    return (
        <Container className="pt-8 pb-12">
            <CustomerDashboard />
        </Container>
    );
}
