import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const tones = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-green-200 bg-green-50 text-green-800",
    info: "border-indigo-200 bg-indigo-50 text-indigo-800",
} as const;

export function Alert({
    tone = "error",
    className,
    children,
}: {
    tone?: keyof typeof tones;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div
            role={tone === "error" ? "alert" : "status"}
            className={cn("rounded-lg border px-3 py-2.5 text-sm", tones[tone], className)}
        >
            {children}
        </div>
    );
}
