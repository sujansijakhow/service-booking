"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    dismissible?: boolean;
    size?: "md" | "lg";
    children: ReactNode;
}

export function Modal({
    open,
    onClose,
    title,
    dismissible = true,
    size = "md",
    children,
}: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (open && !dialog.open) dialog.showModal();
        else if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                if (dismissible) onClose();
            }}
            onClick={(event) => {
                if (dismissible && event.target === dialogRef.current) onClose();
            }}
            className={cn(
                "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/60",
                size === "md" ? "max-w-md" : "max-w-xl",
            )}
        >
            {open && (
                <div className="p-6">
                    <h2 id={titleId} className="mb-4 text-xl font-bold">
                        {title}
                    </h2>
                    {children}
                </div>
            )}
        </dialog>
    );
}
