import { ApiError, parseErrorResponse } from "@/lib/api/errors";
import { clearTokens, getTokens, setTokens, type StoredTokens } from "@/lib/api/tokens";
import type { TokenPair } from "@/lib/types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(
    /\/$/,
    "",
);

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    query?: Record<string, QueryValue>;
    /** Attach the access token and refresh it once it expires. Defaults to true. */
    auth?: boolean;
    signal?: AbortSignal;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
    const url = new URL(`${API_URL}${path}`);

    for (const [key, value] of Object.entries(query ?? {})) {
        if (value === null || value === undefined || value === "") continue;
        url.searchParams.set(key, String(value));
    }

    return url.toString();
}

async function send(
    path: string,
    options: RequestOptions,
    accessToken: string | null,
): Promise<Response> {
    const headers: Record<string, string> = { Accept: "application/json" };

    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    try {
        return await fetch(buildUrl(path, options.query), {
            method: options.method ?? "GET",
            headers,
            body: options.body === undefined ? undefined : JSON.stringify(options.body),
            signal: options.signal,
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;

        throw new ApiError(
            0,
            "network_error",
            "Cannot reach the server. Check your connection and try again.",
        );
    }
}

let refreshInFlight: Promise<StoredTokens> | null = null;

async function performRefresh(staleRefreshToken: string): Promise<StoredTokens> {
    const current = getTokens();

    if (!current) {
        throw new ApiError(401, "session_ended", "Your session has ended. Please log in again.");
    }

    // Another tab rotated the token while we waited for the lock: use its result
    if (current.refreshToken !== staleRefreshToken) return current;

    const response = await send(
        "/auth/refresh",
        { method: "POST", body: { refresh_token: current.refreshToken }, auth: false },
        null,
    );

    if (!response.ok) {
        const error = await parseErrorResponse(response);

        // Only a definite rejection ends the session, so a server hiccup does not log anyone out
        if (error.status === 401) clearTokens();
        throw error;
    }

    const pair = (await response.json()) as TokenPair;
    const tokens = { accessToken: pair.access_token, refreshToken: pair.refresh_token };

    setTokens(tokens);
    return tokens;
}

function refreshSession(staleRefreshToken: string): Promise<StoredTokens> {
    if (refreshInFlight) return refreshInFlight;

    const run = () => performRefresh(staleRefreshToken);
    const promise: Promise<StoredTokens> =
        typeof navigator !== "undefined" && "locks" in navigator
            ? Promise.resolve(navigator.locks.request("servicebook-refresh", run))
            : run();

    const inFlight = promise.finally(() => {
        refreshInFlight = null;
    });
    refreshInFlight = inFlight;
    return inFlight;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const useAuth = options.auth ?? true;
    let tokens = useAuth ? getTokens() : null;
    let response = await send(path, options, tokens?.accessToken ?? null);

    if (response.status === 401 && tokens) {
        const error = await parseErrorResponse(response);

        if (error.code !== "token_expired") {
            // A forged, malformed or revoked token cannot be fixed by refreshing
            if (error.code === "invalid_token") clearTokens();
            throw error;
        }

        tokens = await refreshSession(tokens.refreshToken);
        response = await send(path, options, tokens.accessToken);
    }

    if (!response.ok) {
        const error = await parseErrorResponse(response);

        // A fresh token was still rejected, so the session is no longer valid
        if (error.status === 401 && useAuth && tokens) clearTokens();
        throw error;
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
}
