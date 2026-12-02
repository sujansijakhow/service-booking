"use client";

import Link from "next/link";

import { ServiceBookCard } from "@/components/services/service-book-card";
import { DurationChip } from "@/components/services/service-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { ClockIcon, TagIcon } from "@/components/ui/icons";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { useService } from "@/hooks/use-services";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { formatDuration } from "@/lib/format";

function DetailSkeleton() {
    return (
        <div role="status" aria-label="Loading service" className="mt-5">
            <div className="flex items-center gap-4">
                <Skeleton className="h-[62px] w-12" />
                <Skeleton className="h-9 w-72" />
            </div>
            <div className="mt-6 flex flex-wrap gap-6">
                <Skeleton className="h-64 flex-[2_1_420px]" />
                <Skeleton className="h-56 flex-[1_1_280px]" />
            </div>
        </div>
    );
}

export function ServiceDetail({ serviceId }: { serviceId: number }) {
    const query = useService(serviceId);

    function renderBody() {
        if (query.isPending) return <DetailSkeleton />;

        if (query.isError) {
            const notFound = query.error instanceof ApiError && query.error.status === 404;

            return (
                <div className="mt-6">
                    {notFound ? (
                        <EmptyState
                            title="Service not found"
                            description="It may have been removed, or the link is incorrect."
                            action={<ButtonLink href="/services">Browse services</ButtonLink>}
                        />
                    ) : (
                        <ErrorState
                            message={getErrorMessage(query.error)}
                            onRetry={() => void query.refetch()}
                        />
                    )}
                </div>
            );
        }

        const service = query.data;

        return (
            <>
                <div className="my-5 flex flex-wrap items-center gap-4">
                    <DurationChip minutes={service.duration_minutes} />
                    <div>
                        <h1 className="text-3xl leading-tight font-bold">{service.name}</h1>
                        <p className="mt-1.5 text-sm text-slate-500">{service.category}</p>
                    </div>
                    <Badge tone={service.is_available ? "green" : "red"} className="ml-auto">
                        {service.is_available ? "Available" : "Unavailable"}
                    </Badge>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
                    <Card className="p-7">
                        <h2 className="text-[17px] font-semibold">About this service</h2>
                        <p className="mt-3 mb-6 leading-relaxed whitespace-pre-line text-slate-700">
                            {service.description ||
                                "No description has been added for this service yet."}
                        </p>

                        <h2 className="text-[17px] font-semibold">Details</h2>
                        <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                            <ClockIcon />
                            Takes about {formatDuration(service.duration_minutes)}
                        </p>
                        <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                            <TagIcon />
                            {service.category}
                        </p>
                    </Card>

                    <div className="lg:sticky lg:top-4">
                        <ServiceBookCard service={service} />
                    </div>
                </div>
            </>
        );
    }

    return (
        <Container className="pt-6 pb-12">
            <Link href="/services" className="text-sm font-medium text-indigo-600 hover:underline">
                ← All services
            </Link>
            {renderBody()}
        </Container>
    );
}
