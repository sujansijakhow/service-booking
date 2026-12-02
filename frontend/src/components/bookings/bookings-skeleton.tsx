import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/states";

export function BookingsSkeleton({ rows = 3 }: { rows?: number }) {
    return (
        <div role="status" aria-label="Loading bookings" className="flex flex-col gap-3">
            {Array.from({ length: rows }, (_, index) => (
                <Card key={index} className="flex justify-between gap-4 p-5">
                    <div className="flex-1">
                        <Skeleton className="h-5 w-1/2" />
                        <Skeleton className="mt-3 h-4 w-2/5" />
                        <Skeleton className="mt-2 h-4 w-1/3" />
                    </div>
                    <Skeleton className="h-8 w-20" />
                </Card>
            ))}
        </div>
    );
}
