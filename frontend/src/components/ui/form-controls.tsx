"use client";

import {
    Children,
    forwardRef,
    isValidElement,
    useId,
    useState,
    useEffect,
    useRef,
    type InputHTMLAttributes,
    type KeyboardEvent as ReactKeyboardEvent,
    type ReactNode,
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

interface SelectOption {
    value: string;
    label: ReactNode;
    disabled: boolean;
}

interface SelectOptionProps {
    value?: string | number | readonly string[];
    disabled?: boolean;
    children?: ReactNode;
}

interface SelectChangeEvent {
    target: { value: string };
}

interface SelectProps extends FieldProps {
    id?: string;
    className?: string;
    value?: string;
    defaultValue?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    children?: ReactNode;
    onChange?: (event: SelectChangeEvent) => void;
}

function getOptions(children: ReactNode): SelectOption[] {
    return Children.toArray(children).flatMap((child) => {
        if (!isValidElement<SelectOptionProps>(child) || child.type !== "option") return [];

        const label = child.props.children;
        const fallbackValue =
            typeof label === "string" || typeof label === "number" ? String(label) : "";

        return [
            {
                value: String(child.props.value ?? fallbackValue),
                label,
                disabled: child.props.disabled ?? false,
            },
        ];
    });
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
    {
        label,
        error,
        hint,
        labelHidden,
        labelClassName,
        id,
        className,
        value,
        defaultValue,
        name,
        disabled = false,
        required = false,
        children,
        onChange,
    },
    ref,
) {
    const { messageId, controlProps } = useField(id, error, hint);
    const rootRef = useRef<HTMLDivElement>(null);
    const listboxId = `${controlProps.id}-options`;
    const options = getOptions(children);
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? "");
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const typeahead = useRef("");
    const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const selectedValue = value ?? uncontrolledValue;
    const selectedOption = options.find((option) => option.value === selectedValue);

    useEffect(() => {
        function handlePointerDown(event: PointerEvent) {
            if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
                setOpen(false);
            }
        }

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, []);

    useEffect(
        () => () => {
            if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
        },
        [],
    );

    function findEnabledIndex(start: number, direction: 1 | -1): number {
        if (options.length === 0) return -1;

        for (let offset = 0; offset < options.length; offset += 1) {
            const index = (start + direction * offset + options.length) % options.length;
            if (!options[index].disabled) return index;
        }

        return -1;
    }

    function initialIndex(direction: 1 | -1 = 1): number {
        const selectedIndex = options.findIndex(
            (option) => option.value === selectedValue && !option.disabled,
        );

        if (selectedIndex >= 0) return selectedIndex;
        return findEnabledIndex(direction === 1 ? 0 : options.length - 1, direction);
    }

    function chooseOption(index: number) {
        const option = options[index];
        if (!option || option.disabled) return;

        if (value === undefined) setUncontrolledValue(option.value);
        onChange?.({ target: { value: option.value } });
        setOpen(false);
    }

    function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const direction: 1 | -1 = event.key === "ArrowDown" ? 1 : -1;

            if (!open) {
                setActiveIndex(initialIndex(direction));
                setOpen(true);
            } else {
                setActiveIndex((current) => findEnabledIndex(current + direction, direction));
            }
            return;
        }

        if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            const direction = event.key === "Home" ? 1 : -1;
            const start = direction === 1 ? 0 : options.length - 1;
            setActiveIndex(findEnabledIndex(start, direction));
            setOpen(true);
            return;
        }

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (open) chooseOption(activeIndex);
            else {
                setActiveIndex(initialIndex());
                setOpen(true);
            }
            return;
        }

        if (event.key === "Escape" && open) {
            event.preventDefault();
            setOpen(false);
            return;
        }

        if (event.key === "Tab") {
            setOpen(false);
            return;
        }

        if (event.key.length === 1 && /^[a-z0-9]$/i.test(event.key)) {
            typeahead.current += event.key.toLocaleLowerCase();
            if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
            typeaheadTimer.current = setTimeout(() => {
                typeahead.current = "";
            }, 500);

            const match = options.findIndex(
                (option) =>
                    !option.disabled &&
                    typeof option.label === "string" &&
                    option.label.toLocaleLowerCase().startsWith(typeahead.current),
            );
            if (match >= 0) {
                setActiveIndex(match);
                setOpen(true);
            }
        }
    }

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
            <div ref={rootRef} className="relative">
                {name && (
                    <input type="hidden" name={name} value={selectedValue} disabled={disabled} />
                )}
                <button
                    ref={ref}
                    type="button"
                    role="combobox"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    aria-activedescendant={
                        open && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined
                    }
                    aria-required={required || undefined}
                    disabled={disabled}
                    onKeyDown={handleKeyDown}
                    onClick={() => {
                        if (open) setOpen(false);
                        else {
                            setActiveIndex(initialIndex());
                            setOpen(true);
                        }
                    }}
                    className={cn(
                        controlStyles,
                        "flex min-h-11 cursor-pointer items-center justify-between gap-3 text-left disabled:cursor-not-allowed",
                        className,
                    )}
                    {...controlProps}
                >
                    <span className="truncate">
                        {selectedOption?.label ?? <span className="text-slate-500">Select…</span>}
                    </span>
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className={cn(
                            "size-4 shrink-0 text-slate-500 transition-transform",
                            open && "rotate-180",
                        )}
                    >
                        <path
                            fillRule="evenodd"
                            d="M5.22 7.47a.75.75 0 0 1 1.06 0L10 11.19l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.53a.75.75 0 0 1 0-1.06Z"
                            clipRule="evenodd"
                        />
                    </svg>
                </button>
                <div
                    id={listboxId}
                    role="listbox"
                    aria-labelledby={controlProps.id}
                    hidden={!open}
                    className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                >
                    {options.map((option, index) => (
                        <div
                            key={`${option.value}-${index}`}
                            id={`${listboxId}-${index}`}
                            role="option"
                            aria-selected={option.value === selectedValue}
                            aria-disabled={option.disabled || undefined}
                            onPointerMove={() => {
                                if (!option.disabled) setActiveIndex(index);
                            }}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => chooseOption(index)}
                            className={cn(
                                "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-slate-800",
                                index === activeIndex && "bg-indigo-50",
                                option.value === selectedValue && "font-semibold text-indigo-900",
                                option.disabled && "cursor-not-allowed opacity-50",
                            )}
                        >
                            <span>{option.label}</span>
                            {option.value === selectedValue && (
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 20 20"
                                    fill="currentColor"
                                    className="size-4 shrink-0 text-indigo-700"
                                >
                                    <path
                                        fillRule="evenodd"
                                        d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.5 7.563a1 1 0 0 1-1.42-.002l-3.5-3.563a1 1 0 1 1 1.426-1.406l2.79 2.84 6.79-6.84a1 1 0 0 1 1.408-.006Z"
                                        clipRule="evenodd"
                                    />
                                </svg>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </FieldFrame>
    );
});
