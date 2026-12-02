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
                    <div className="mb-4 flex items-start justify-between gap-4">
                        <h2 id={titleId} className="text-xl font-bold">
                            {title}
                        </h2>
                        {dismissible && (
                            <button
                                type="button"
                                aria-label={`Close ${title}`}
                                onClick={onClose}
                                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-3 focus-visible:outline-[#C7D2FE]"
                            >
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    className="size-5"
                                >
                                    <path d="m6 6 12 12M18 6 6 18" />
                                </svg>
                            </button>
                        )}
                    </div>
                    {children}
                </div>
            )}
        </dialog>
    );
}
