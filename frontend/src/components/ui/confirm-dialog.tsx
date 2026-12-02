"use client";

import type { ReactNode } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function ConfirmDialog({
    open,
    title,
    confirmLabel,
    cancelLabel = "Go back",
    pending = false,
    error,
    onConfirm,
    onClose,
    children,
}: {
    open: boolean;
    title: string;
    confirmLabel: string;
    cancelLabel?: string;
    pending?: boolean;
    error?: string | null;
    onConfirm: () => void;
    onClose: () => void;
    children: ReactNode;
}) {
    return (
        <Modal open={open} onClose={onClose} title={title} dismissible={!pending}>
            <div className="space-y-4">
                <div className="space-y-2 text-sm text-slate-700">{children}</div>

                {error && <Alert>{error}</Alert>}

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose} disabled={pending}>
                        {cancelLabel}
                    </Button>
                    <Button variant="danger" loading={pending} onClick={onConfirm}>
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
