import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface IconProps {
    className?: string;
}

function Icon({ className, children }: IconProps & { children: ReactNode }) {
    return (
        <svg
            width={14}
            height={14}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={cn("shrink-0", className)}
        >
            {children}
        </svg>
    );
}

export function ClockIcon({ className }: IconProps) {
    return (
        <Icon className={className}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </Icon>
    );
}

export function TagIcon({ className }: IconProps) {
    return (
        <Icon className={className}>
            <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
            <circle cx="7.5" cy="7.5" r="1" />
        </Icon>
    );
}

export function MapPinIcon({ className }: IconProps) {
    return (
        <Icon className={className}>
            <path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" />
            <circle cx="12" cy="10" r="2.5" />
        </Icon>
    );
}
