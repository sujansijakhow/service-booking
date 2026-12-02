import { apiRequest } from "@/lib/api/client";
import { clearTokens, getTokens, setTokens } from "@/lib/api/tokens";
import type { TokenPair, User } from "@/lib/types";

export interface RegisterInput {
    email: string;
    full_name: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export const authApi = {
    register: (input: RegisterInput) =>
        apiRequest<User>("/auth/register", { method: "POST", body: input, auth: false }),

    async login(input: LoginInput): Promise<void> {
        const pair = await apiRequest<TokenPair>("/auth/login", {
            method: "POST",
            body: input,
            auth: false,
        });

        setTokens({ accessToken: pair.access_token, refreshToken: pair.refresh_token });
    },

    async logout(): Promise<void> {
        const tokens = getTokens();

        // Clear locally first, so the user is signed out even if the request fails
        clearTokens();
        if (!tokens) return;

        try {
            await apiRequest<void>("/auth/logout", {
                method: "POST",
                body: { refresh_token: tokens.refreshToken },
                auth: false,
            });
        } catch {
            // The refresh token will simply expire on its own
        }
    },

    me: () => apiRequest<User>("/auth/me"),
};
