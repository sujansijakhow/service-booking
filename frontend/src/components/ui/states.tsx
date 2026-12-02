import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
    return (
        <div
            className={cn("animate-pulse rounded-md bg-slate-200", className)}
            aria-hidden="true"
        />
    );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
    return (
        <div
            role="status"
            className="flex items-center justify-center gap-2 py-16 text-sm text-slate-600"
        >
            <Spinner />
            {label}
        </div>
    );
}

export function EmptyState({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <Card className="px-6 py-12 text-center">
            <h3 className="text-[17px] font-semibold">{title}</h3>
            {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
            {action && <div className="mt-5 flex justify-center">{action}</div>}
        </Card>
    );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <Card role="alert" className="px-6 py-12 text-center">
            <h3 className="text-[17px] font-semibold">Something went wrong</h3>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
            {onRetry && (
                <div className="mt-5 flex justify-center">
                    <Button variant="secondary" onClick={onRetry}>
                        Try again
                    </Button>
                </div>
            )}
        </Card>
    );
}
