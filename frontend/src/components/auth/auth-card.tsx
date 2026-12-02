import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

export function AuthCard({
    title,
    subtitle,
    footer,
    children,
}: {
    title: string;
    subtitle: string;
    footer: ReactNode;
    children: ReactNode;
}) {
    return (
        <Card className="mx-auto max-w-[400px] p-7">
            <h1 className="text-2xl leading-tight font-bold">{title}</h1>
            <p className="mt-1.5 mb-5 text-sm text-slate-500">{subtitle}</p>
            {children}
            <p className="mt-4 text-center text-sm text-slate-500">{footer}</p>
        </Card>
    );
}
