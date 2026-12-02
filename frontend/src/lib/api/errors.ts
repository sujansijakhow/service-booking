export interface FieldIssue {
    field: string;
    message: string;
}

export class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details: unknown;

    constructor(status: number, code: string, message: string, details: unknown = null) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }

    get fieldIssues(): FieldIssue[] {
        if (!Array.isArray(this.details)) return [];

        return this.details.filter(
            (item): item is FieldIssue =>
                typeof item?.field === "string" && typeof item?.message === "string",
        );
    }
}

export async function parseErrorResponse(response: Response): Promise<ApiError> {
    try {
        const body = await response.json();
        const error = body?.error;

        if (error && typeof error.code === "string" && typeof error.message === "string") {
            return new ApiError(response.status, error.code, error.message, error.details ?? null);
        }
    } catch {
        // Not JSON, for example an error page from a proxy
    }

    return new ApiError(
        response.status,
        `http_${response.status}`,
        response.status >= 500
            ? "Something went wrong on our side. Please try again."
            : "The request could not be completed.",
    );
}

export function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.message;
    return "Something went wrong. Please try again.";
}
