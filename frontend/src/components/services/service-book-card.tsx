"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/states";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";

export function ServiceBookCard({ service }: { service: Service }) {
    const { user, status } = useAuth();
    const bookPath = `/services/${service.id}/book`;

    function renderAction() {
        if (!service.is_available) {
            return (
                <Button fullWidth disabled>
                    Currently unavailable
                </Button>
            );
        }

        if (status === "unauthenticated") {
            return (
                <ButtonLink href={`/login?next=${encodeURIComponent(bookPath)}`} fullWidth>
                    Log in to book
                </ButtonLink>
            );
        }

        if (user?.role === "ADMIN") {
            return (
                <ButtonLink href="/admin/services" variant="secondary" fullWidth>
                    Manage services
                </ButtonLink>
            );
        }

        if (status === "loading") return <Skeleton className="h-11" />;

        return (
            <ButtonLink href={bookPath} fullWidth>
                Book this service
            </ButtonLink>
        );
    }

    return (
        <Card className="h-full p-6">
            <p className="text-sm text-slate-500">Price</p>
            <p className="mt-1 text-3xl font-bold">{formatPrice(service.price)}</p>
            <p className="mt-1 mb-5 text-sm text-slate-500">
                About {formatDuration(service.duration_minutes)}
            </p>

            {renderAction()}

            <p className="mt-3 text-[13px] text-slate-500">
                You can cancel from My bookings up to 2 hours before your appointment.
            </p>
        </Card>
    );
}
