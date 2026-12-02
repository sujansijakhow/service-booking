import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/states";

export function ListingSkeleton() {
    return (
        <div
            role="status"
            aria-label="Loading services"
            className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5"
        >
            {Array.from({ length: 6 }, (_, index) => (
                <Card key={index} className="p-5">
                    <div className="flex justify-between">
                        <Skeleton className="h-[62px] w-12" />
                        <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                    <Skeleton className="mt-4 h-5 w-3/4" />
                    <Skeleton className="mt-3 h-4 w-1/2" />
                    <Skeleton className="mt-2 h-4 w-1/3" />
                    <Skeleton className="mt-5 h-6 w-2/5" />
                </Card>
            ))}
        </div>
    );
}
