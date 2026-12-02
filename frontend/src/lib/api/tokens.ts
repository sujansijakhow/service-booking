const STORAGE_KEY = "servicebook.session";
const CHANGE_EVENT = "servicebook:session-change";

export interface StoredTokens {
    accessToken: string;
    refreshToken: string;
}

function isBrowser(): boolean {
    return typeof window !== "undefined";
}

export function getTokens(): StoredTokens | null {
    if (!isBrowser()) return null;

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;

        const value = JSON.parse(raw) as Partial<StoredTokens>;
        if (typeof value.accessToken === "string" && typeof value.refreshToken === "string") {
            return { accessToken: value.accessToken, refreshToken: value.refreshToken };
        }
    } catch {
        // Corrupted value or storage blocked: treat as signed out
    }

    return null;
}

export function setTokens(tokens: StoredTokens): void {
    if (!isBrowser()) return;

    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    } catch {
        // Storage blocked: the session will not survive a reload
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearTokens(): void {
    if (!isBrowser()) return;

    try {
        window.localStorage.removeItem(STORAGE_KEY);
    } catch {
        // Ignore
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Fires when the session changes in this tab (custom event) or in another tab (storage event). */
export function onSessionChange(listener: () => void): () => void {
    if (!isBrowser()) return () => {};

    const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === STORAGE_KEY) listener();
    };

    window.addEventListener(CHANGE_EVENT, listener);
    window.addEventListener("storage", onStorage);

    return () => {
        window.removeEventListener(CHANGE_EVENT, listener);
        window.removeEventListener("storage", onStorage);
    };
}
