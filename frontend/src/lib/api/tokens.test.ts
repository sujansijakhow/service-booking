import { describe, expect, it, vi } from "vitest";

import { clearTokens, getTokens, onSessionChange, setTokens } from "@/lib/api/tokens";

const STORAGE_KEY = "servicebook.session";

describe("session tokens", () => {
    it("returns null when nothing is stored", () => {
        expect(getTokens()).toBeNull();
    });

    it("round-trips tokens and clears them", () => {
        setTokens({ accessToken: "a", refreshToken: "r" });
        expect(getTokens()).toEqual({ accessToken: "a", refreshToken: "r" });

        clearTokens();
        expect(getTokens()).toBeNull();
    });

    it.each(["{not json", '{"accessToken":1,"refreshToken":"r"}', '"a string"', "null"])(
        "treats corrupted storage (%s) as signed out",
        (raw) => {
            window.localStorage.setItem(STORAGE_KEY, raw);

            expect(getTokens()).toBeNull();
        },
    );

    it("notifies listeners about changes in this tab until they unsubscribe", () => {
        const listener = vi.fn();
        const unsubscribe = onSessionChange(listener);

        setTokens({ accessToken: "a", refreshToken: "r" });
        clearTokens();
        expect(listener).toHaveBeenCalledTimes(2);

        unsubscribe();
        setTokens({ accessToken: "a", refreshToken: "r" });
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it("notifies listeners about changes made in another tab", () => {
        const listener = vi.fn();
        const unsubscribe = onSessionChange(listener);

        window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
        window.dispatchEvent(new StorageEvent("storage", { key: "something-else" }));

        expect(listener).toHaveBeenCalledTimes(1);
        unsubscribe();
    });
});
