import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ClockIcon, TagIcon } from "@/components/ui/icons";
import { durationChip, formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";

export function DurationChip({ minutes }: { minutes: number }) {
    const { value, unit } = durationChip(minutes);

    return (
        <div
            className="w-12 overflow-hidden rounded-[10px] border border-slate-200 bg-white text-center"
            aria-hidden="true"
        >
            <span className="block bg-indigo-600 py-[3px] text-[10px] font-bold tracking-[0.05em] text-white">
                {unit}
            </span>
            <span className="block py-1 text-xl font-bold">{value}</span>
        </div>
    );
}

export function ServiceCard({ service }: { service: Service }) {
    return (
        <Card className="p-5">
            <div className="flex items-start justify-between">
                <DurationChip minutes={service.duration_minutes} />
                <Badge tone={service.is_available ? "green" : "red"}>
                    {service.is_available ? "Available" : "Unavailable"}
                </Badge>
            </div>

            <h3 className="mt-3.5 mb-2.5 text-[17px] font-semibold">{service.name}</h3>

            <p className="flex items-center gap-2 text-sm text-slate-500">
                <ClockIcon />
                {formatDuration(service.duration_minutes)}
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-slate-500">
                <TagIcon />
                {service.category}
            </p>

            <div className="-mx-5 mt-4 flex items-center justify-between border-t border-slate-200 px-5 pt-3.5">
                <span className="text-lg font-bold">{formatPrice(service.price)}</span>
                <Link
                    href={`/services/${service.id}`}
                    aria-label={`View details for ${service.name}`}
                    className="cursor-pointer text-[13px] font-semibold text-indigo-600 hover:underline"
                >
                    View details
                </Link>
            </div>
        </Card>
    );
}
