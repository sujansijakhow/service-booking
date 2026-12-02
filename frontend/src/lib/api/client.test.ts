import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { getTokens, setTokens } from "@/lib/api/tokens";

const fetchMock = vi.fn<typeof fetch>();

const newPair = {
    access_token: "access-2",
    refresh_token: "refresh-2",
    token_type: "bearer",
    expires_in: 900,
};

function reply(status: number, body?: unknown): Response {
    return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

function apiError(status: number, code: string, message = "Error", details: unknown = null) {
    return reply(status, { error: { code, message, details } });
}

function bearerOf(init?: RequestInit): string | undefined {
    return (init?.headers as Record<string, string> | undefined)?.Authorization;
}

function authHeaderOfCall(index: number): string | undefined {
    return bearerOf(fetchMock.mock.calls[index][1]);
}

function requestsTo(path: string) {
    return fetchMock.mock.calls.filter(([url]) => String(url).includes(path));
}

beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    setTokens({ accessToken: "access-1", refreshToken: "refresh-1" });
});

afterEach(() => {
    Reflect.deleteProperty(navigator, "locks");
});

describe("requests", () => {
    it("sends the access token and parses the response", async () => {
        fetchMock.mockResolvedValueOnce(reply(200, { id: 1 }));

        await expect(apiRequest("/auth/me")).resolves.toEqual({ id: 1 });

        expect(authHeaderOfCall(0)).toBe("Bearer access-1");
    });

    it("sends no token when auth is switched off", async () => {
        fetchMock.mockResolvedValueOnce(reply(200, []));

        await apiRequest("/services", { auth: false });

        expect(authHeaderOfCall(0)).toBeUndefined();
    });

    it("builds the query string and skips empty values", async () => {
        fetchMock.mockResolvedValueOnce(reply(200, []));

        await apiRequest("/services", {
            auth: false,
            query: {
                search: "clean",
                page: 2,
                category: "",
                min_price: undefined,
                is_available: false,
                other: null,
            },
        });

        const url = new URL(String(fetchMock.mock.calls[0][0]));
        expect(Object.fromEntries(url.searchParams)).toEqual({
            search: "clean",
            page: "2",
            is_available: "false",
        });
    });

    it("returns undefined for 204 responses", async () => {
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

        await expect(apiRequest("/auth/logout", { method: "POST" })).resolves.toBeUndefined();
    });
});

describe("errors", () => {
    it("turns API errors into ApiError with field issues", async () => {
        fetchMock.mockResolvedValueOnce(
            apiError(422, "validation_error", "Request validation failed", [
                { field: "password", message: "Too short" },
            ]),
        );

        const error = await apiRequest("/auth/register", {
            method: "POST",
            body: {},
            auth: false,
        }).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 422, code: "validation_error" });
        if (!(error instanceof ApiError)) throw error;
        expect(error.fieldIssues).toEqual([{ field: "password", message: "Too short" }]);
    });

    it("handles a non-JSON error page", async () => {
        fetchMock.mockResolvedValueOnce(new Response("<html>Bad gateway</html>", { status: 502 }));

        await expect(apiRequest("/services", { auth: false })).rejects.toMatchObject({
            status: 502,
            code: "http_502",
        });
    });

    it("reports a network failure", async () => {
        fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

        await expect(apiRequest("/services", { auth: false })).rejects.toMatchObject({
            status: 0,
            code: "network_error",
        });
    });

    it("leaves the session alone when a request without auth fails with 401", async () => {
        fetchMock.mockResolvedValueOnce(apiError(401, "invalid_credentials"));

        await expect(
            apiRequest("/auth/login", { method: "POST", body: {}, auth: false }),
        ).rejects.toMatchObject({ code: "invalid_credentials" });

        expect(getTokens()).not.toBeNull();
    });
});

describe("token refresh", () => {
    it("refreshes an expired token once and retries the request", async () => {
        fetchMock
            .mockResolvedValueOnce(apiError(401, "token_expired"))
            .mockResolvedValueOnce(reply(200, newPair))
            .mockResolvedValueOnce(reply(200, { ok: true }));

        await expect(apiRequest("/bookings")).resolves.toEqual({ ok: true });

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(String(fetchMock.mock.calls[1][0])).toContain("/auth/refresh");
        expect(JSON.parse(fetchMock.mock.calls[1][1]?.body as string)).toEqual({
            refresh_token: "refresh-1",
        });
        expect(authHeaderOfCall(2)).toBe("Bearer access-2");
        expect(getTokens()).toEqual({ accessToken: "access-2", refreshToken: "refresh-2" });
    });

    it("shares one refresh between simultaneous requests", async () => {
        fetchMock.mockImplementation(async (input, init) => {
            if (String(input).includes("/auth/refresh")) {
                await new Promise((resolve) => setTimeout(resolve, 20));
                return reply(200, newPair);
            }

            return bearerOf(init) === "Bearer access-1"
                ? apiError(401, "token_expired")
                : reply(200, { ok: true });
        });

        const results = await Promise.all([apiRequest("/a"), apiRequest("/b"), apiRequest("/c")]);

        expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
        expect(requestsTo("/auth/refresh")).toHaveLength(1);
    });

    it("uses tokens rotated by another tab instead of refreshing again", async () => {
        fetchMock.mockImplementationOnce(async () => {
            setTokens({ accessToken: "access-2", refreshToken: "refresh-2" });
            return apiError(401, "token_expired");
        });
        fetchMock.mockResolvedValueOnce(reply(200, { ok: true }));

        await expect(apiRequest("/bookings")).resolves.toEqual({ ok: true });

        expect(requestsTo("/auth/refresh")).toHaveLength(0);
        expect(authHeaderOfCall(1)).toBe("Bearer access-2");
    });

    it("serialises refreshes across tabs with the Web Locks API", async () => {
        const request = vi.fn((_name: string, callback: () => Promise<unknown>) => callback());
        Object.defineProperty(navigator, "locks", { value: { request }, configurable: true });

        fetchMock
            .mockResolvedValueOnce(apiError(401, "token_expired"))
            .mockResolvedValueOnce(reply(200, newPair))
            .mockResolvedValueOnce(reply(200, { ok: true }));

        await apiRequest("/bookings");

        expect(request).toHaveBeenCalledWith("servicebook-refresh", expect.any(Function));
    });

    it("ends the session when the refresh token is rejected", async () => {
        fetchMock
            .mockResolvedValueOnce(apiError(401, "token_expired"))
            .mockResolvedValueOnce(apiError(401, "refresh_token_reused", "Token revoked"));

        await expect(apiRequest("/bookings")).rejects.toMatchObject({
            status: 401,
            code: "refresh_token_reused",
        });

        expect(getTokens()).toBeNull();
    });

    it("keeps the session when the refresh fails for a temporary reason", async () => {
        fetchMock
            .mockResolvedValueOnce(apiError(401, "token_expired"))
            .mockRejectedValueOnce(new TypeError("Failed to fetch"));

        await expect(apiRequest("/bookings")).rejects.toMatchObject({ code: "network_error" });
        expect(getTokens()).not.toBeNull();

        fetchMock
            .mockResolvedValueOnce(apiError(401, "token_expired"))
            .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));

        await expect(apiRequest("/bookings")).rejects.toMatchObject({ code: "http_503" });
        expect(getTokens()).not.toBeNull();
    });

    it("does not try to refresh a token that is simply invalid", async () => {
        fetchMock.mockResolvedValueOnce(apiError(401, "invalid_token"));

        await expect(apiRequest("/bookings")).rejects.toMatchObject({ code: "invalid_token" });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(getTokens()).toBeNull();
    });

    it("ends the session when a freshly refreshed token is still rejected", async () => {
        fetchMock
            .mockResolvedValueOnce(apiError(401, "token_expired"))
            .mockResolvedValueOnce(reply(200, newPair))
            .mockResolvedValueOnce(apiError(401, "invalid_token"));

        await expect(apiRequest("/bookings")).rejects.toMatchObject({ status: 401 });

        expect(getTokens()).toBeNull();
    });
});
