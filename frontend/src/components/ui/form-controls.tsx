"use client";

import {
    forwardRef,
    useState,
    useId,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from "react";

import { cn } from "@/lib/utils";

const controlStyles =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm placeholder:text-slate-500 disabled:bg-slate-100 aria-[invalid=true]:border-red-600 focus-visible:border-indigo-700 focus-visible:outline-3 focus-visible:outline-[#C7D2FE] focus-visible:outline-offset-0";

interface FieldProps {
    label: string;
    error?: string;
    hint?: string;
    labelHidden?: boolean;
    labelClassName?: string;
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
    labelHidden,
    labelClassName,
    children,
}: FieldProps & { htmlFor: string; messageId: string; children: ReactNode }) {
    return (
        <div>
            <label
                htmlFor={htmlFor}
                className={cn(
                    "mb-1.5 block text-sm font-medium",
                    labelHidden && "sr-only",
                    labelClassName,
                )}
            >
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
    { label, error, hint, labelHidden, labelClassName, id, className, type = "text", ...props },
    ref,
) {
    const { messageId, controlProps } = useField(id, error, hint);
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";

    return (
        <FieldFrame
            label={label}
            htmlFor={controlProps.id}
            messageId={messageId}
            error={error}
            hint={hint}
            labelHidden={labelHidden}
            labelClassName={labelClassName}
        >
            {isPassword ? (
                <div className="relative">
                    <input
                        ref={ref}
                        type={showPassword ? "text" : "password"}
                        className={cn(controlStyles, "pr-11", className)}
                        {...controlProps}
                        {...props}
                    />
                    <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((visible) => !visible)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-500 hover:text-slate-800 focus-visible:outline-offset-0"
                    >
                        {showPassword ? (
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="size-5"
                            >
                                <path d="m3 3 18 18" />
                                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                                <path d="M9.9 5.2A11 11 0 0 1 12 5c5.5 0 9 7 9 7a15.7 15.7 0 0 1-3.1 3.8" />
                                <path d="M6.2 6.2C3.9 7.7 2 12 2 12s3.5 7 10 7a10.9 10.9 0 0 0 3-.4" />
                            </svg>
                        ) : (
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                className="size-5"
                            >
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        )}
                    </button>
                </div>
            ) : (
                <input
                    ref={ref}
                    type={type}
                    className={cn(controlStyles, className)}
                    {...controlProps}
                    {...props}
                />
            )}
        </FieldFrame>
    );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
    { label, error, hint, labelHidden, labelClassName, id, className, ...props },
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
            labelHidden={labelHidden}
            labelClassName={labelClassName}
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
    { label, error, hint, labelHidden, labelClassName, id, className, children, ...props },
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
            labelHidden={labelHidden}
            labelClassName={labelClassName}
        >
            <select ref={ref} className={cn(controlStyles, className)} {...controlProps} {...props}>
                {children}
            </select>
        </FieldFrame>
    );
});
