import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { ApiError, getErrorMessage } from "@/lib/api/errors";

interface Options<T extends FieldValues> {
    formFields: readonly Path<T>[];
    fields?: Partial<Record<string, Path<T>>>;
    codes?: Partial<Record<string, Path<T>>>;
}

export function applyServerError<T extends FieldValues>(
    error: unknown,
    setError: UseFormSetError<T>,
    { formFields, fields = {}, codes = {} }: Options<T>,
): string | null {
    if (!(error instanceof ApiError)) return getErrorMessage(error);

    const codeField = codes[error.code];
    if (codeField) {
        setError(codeField, { type: "server", message: error.message });
        return null;
    }

    const leftover: string[] = [];
    let attached = false;

    for (const issue of error.fieldIssues) {
        const name = fields[issue.field] ?? formFields.find((field) => field === issue.field);

        if (name) {
            setError(name, { type: "server", message: issue.message });
            attached = true;
        } else {
            leftover.push(issue.message);
        }
    }

    if (leftover.length > 0) return leftover.join(" ");
    return attached ? null : error.message;
}
