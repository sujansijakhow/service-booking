import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/states";

export function StatCard({
    label,
    value,
    hint,
    loading = false,
}: {
    label: string;
    value: number | string | undefined;
    hint: string;
    loading?: boolean;
}) {
    return (
        <Card className="flex-[1_1_220px] p-5">
            <p className="text-sm text-slate-600">{label}</p>
            <div className="mt-1.5 text-3xl font-bold">
                {loading ? <Skeleton className="mt-2 h-8 w-16" /> : (value ?? "—")}
            </div>
            <p className="mt-1 text-[13px] text-slate-600">{hint}</p>
        </Card>
    );
}
