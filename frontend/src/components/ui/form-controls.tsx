import {
    forwardRef,
    useId,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from "react";

import { cn } from "@/lib/utils";

const controlStyles =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm placeholder:text-slate-500 disabled:bg-slate-100 aria-[invalid=true]:border-red-600";

interface FieldProps {
    label: string;
    error?: string;
    hint?: string;
}

function useField(id: string | undefined, error?: string, hint?: string) {
    const generatedId = useId();
    const controlId = id ?? generatedId;
    const messageId = `${controlId}-message`;

    return {
        messageId,
        controlProps: {
            id: controlId,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": error || hint ? messageId : undefined,
        },
    };
}

function FieldFrame({
    label,
    htmlFor,
    messageId,
    error,
    hint,
    children,
}: FieldProps & { htmlFor: string; messageId: string; children: ReactNode }) {
    return (
        <div>
            <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
                {label}
            </label>
            {children}
            {error ? (
                <p id={messageId} className="mt-1.5 text-sm text-red-700">
                    {error}
                </p>
            ) : hint ? (
                <p id={messageId} className="mt-1.5 text-sm text-slate-500">
                    {hint}
                </p>
            ) : null}
        </div>
    );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & FieldProps;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
    { label, error, hint, id, className, ...props },
    ref,
) {
    const { messageId, controlProps } = useField(id, error, hint);

    return (
        <FieldFrame
            label={label}
            htmlFor={controlProps.id}
            messageId={messageId}
            error={error}
            hint={hint}
        >
            <input
                ref={ref}
                className={cn(controlStyles, className)}
                {...controlProps}
                {...props}
            />
        </FieldFrame>
    );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
    { label, error, hint, id, className, ...props },
    ref,
) {
    const { messageId, controlProps } = useField(id, error, hint);

    return (
        <FieldFrame
            label={label}
            htmlFor={controlProps.id}
            messageId={messageId}
            error={error}
            hint={hint}
        >
            <textarea
                ref={ref}
                className={cn(controlStyles, className)}
                {...controlProps}
                {...props}
            />
        </FieldFrame>
    );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & FieldProps;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
    { label, error, hint, id, className, children, ...props },
    ref,
) {
    const { messageId, controlProps } = useField(id, error, hint);

    return (
        <FieldFrame
            label={label}
            htmlFor={controlProps.id}
            messageId={messageId}
            error={error}
            hint={hint}
        >
            <select ref={ref} className={cn(controlStyles, className)} {...controlProps} {...props}>
                {children}
            </select>
        </FieldFrame>
    );
});
