import type { ComponentProps, ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/utils";

export function Table({ caption, children }: { caption: string; children: ReactNode }) {
    return (
        <Card className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
                <caption className="sr-only">{caption}</caption>
                {children}
            </table>
        </Card>
    );
}

export function Th({ className, ...props }: ComponentProps<"th">) {
    return (
        <th
            scope="col"
            className={cn(
                "border-b border-slate-200 px-4 py-3 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase",
                className,
            )}
            {...props}
        />
    );
}

export function Td({ className, ...props }: ComponentProps<"td">) {
    return (
        <td
            className={cn("border-b border-slate-100 px-4 py-3.5 align-top text-sm", className)}
            {...props}
        />
    );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <Card role="status" aria-label="Loading" className="divide-y divide-slate-100">
            {Array.from({ length: rows }, (_, index) => (
                <div key={index} className="flex items-center gap-4 px-4 py-4">
                    <Skeleton className="h-5 w-1/4" />
                    <Skeleton className="h-5 w-1/5" />
                    <Skeleton className="h-5 w-1/6" />
                    <Skeleton className="ml-auto h-5 w-16" />
                </div>
            ))}
        </Card>
    );
}
