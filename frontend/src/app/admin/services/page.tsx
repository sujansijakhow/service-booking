import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminServicesPage } from "@/components/admin/admin-services-page";
import { Container } from "@/components/ui/container";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Manage services" };
export const instant = false;

export default function AdminServicesRoute() {
    return (
        <Container className="pt-8 pb-12">
            <Suspense fallback={<LoadingState label="Loading services…" />}>
                <AdminServicesPage />
            </Suspense>
        </Container>
    );
}
