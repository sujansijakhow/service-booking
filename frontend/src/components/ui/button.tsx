import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "danger";
type Size = "md" | "sm";

const base =
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border font-semibold transition-colors focus-visible:border-indigo-700 focus-visible:outline-3 focus-visible:outline-[#C7D2FE] focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
    primary: "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700",
    secondary: "border-slate-300 bg-white text-slate-900 hover:bg-slate-50",
    danger: "border-red-200 bg-white text-red-700 hover:bg-red-50",
};

const sizes: Record<Size, string> = {
    md: "min-h-11 px-4 py-2 text-sm",
    sm: "min-h-9 px-3 py-1.5 text-[13px]",
};

interface StyleOptions {
    variant?: Variant;
    size?: Size;
    fullWidth?: boolean;
    className?: string;
}

export function buttonStyles({
    variant = "primary",
    size = "md",
    fullWidth = false,
    className,
}: StyleOptions = {}): string {
    return cn(base, variants[variant], sizes[size], fullWidth && "w-full", className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions {
    loading?: boolean;
}

export function Button({
    variant,
    size,
    fullWidth,
    className,
    loading = false,
    disabled,
    type = "button",
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={buttonStyles({ variant, size, fullWidth, className })}
            {...props}
        >
            {loading && <Spinner />}
            {children}
        </button>
    );
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleOptions;

export function ButtonLink({ variant, size, fullWidth, className, ...props }: ButtonLinkProps) {
    return <Link className={buttonStyles({ variant, size, fullWidth, className })} {...props} />;
}
