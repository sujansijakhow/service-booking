"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import { authApi, type LoginInput, type RegisterInput } from "@/lib/api/auth";
import { getTokens, onSessionChange } from "@/lib/api/tokens";
import type { User } from "@/lib/types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

type SessionState = "unknown" | "present" | "absent";

interface AuthContextValue {
    user: User | null;
    status: AuthStatus;
    login: (input: LoginInput) => Promise<User>;
    register: (input: RegisterInput) => Promise<User>;
    logout: () => void;
    retry: () => void;
}

const ME_KEY = ["auth", "me"] as const;

const AuthContext = createContext<AuthContextValue | null>(null);

function getSessionState(): SessionState {
    return getTokens() ? "present" : "absent";
}

function getServerSessionState(): SessionState {
    return "unknown";
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const session = useSyncExternalStore(onSessionChange, getSessionState, getServerSessionState);

    const me = useQuery({
        queryKey: ME_KEY,
        queryFn: authApi.me,
        enabled: session === "present",
        staleTime: 5 * 60_000,
        retry: false,
    });

    const previousSession = useRef(session);

    useEffect(() => {
        if (previousSession.current === "present" && session === "absent") {
            queryClient.clear();
        }
        previousSession.current = session;
    }, [session, queryClient]);

    let status: AuthStatus;
    if (session === "unknown") status = "loading";
    else if (session === "absent") status = "unauthenticated";
    else if (me.data) status = "authenticated";
    else if (me.isError) status = "error";
    else status = "loading";

    const login = useCallback(
        async (input: LoginInput) => {
            await authApi.login(input);
            return queryClient.fetchQuery({
                queryKey: ME_KEY,
                queryFn: authApi.me,
                staleTime: 0,
            });
        },
        [queryClient],
    );

    const register = useCallback(
        async (input: RegisterInput) => {
            await authApi.register(input);
            return login({ email: input.email, password: input.password });
        },
        [login],
    );

    const logout = useCallback(() => {
        void authApi.logout();
    }, []);

    const retry = useCallback(() => {
        void me.refetch();
    }, [me]);

    const value = useMemo<AuthContextValue>(
        () => ({
            user: status === "authenticated" ? (me.data ?? null) : null,
            status,
            login,
            register,
            logout,
            retry,
        }),
        [status, me.data, login, register, logout, retry],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
    return context;
}
