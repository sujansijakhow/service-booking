import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ServiceDetail } from "@/components/services/service-detail";
import { Container } from "@/components/ui/container";
import { LoadingState } from "@/components/ui/states";
import { parseId } from "@/lib/ids";

export const metadata: Metadata = { title: "Service details" };

export default function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <Suspense
            fallback={
                <Container className="pt-6 pb-12">
                    <LoadingState label="Loading service…" />
                </Container>
            }
        >
            <ServiceDetailRoute params={params} />
        </Suspense>
    );
}

async function ServiceDetailRoute({ params }: { params: Promise<{ id: string }> }) {
    const serviceId = parseId((await params).id);

    if (serviceId === null) notFound();

    return <ServiceDetail serviceId={serviceId} />;
}
