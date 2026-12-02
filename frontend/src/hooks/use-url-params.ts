"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

type Changes = Record<string, string | null | undefined>;

export function useUrlParams() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const update = useCallback(
        (changes: Changes, mode: "push" | "replace" = "push") => {
            const next = new URLSearchParams(searchParams.toString());

            for (const [key, value] of Object.entries(changes)) {
                if (value) next.set(key, value);
                else next.delete(key);
            }

            if (!("page" in changes)) next.delete("page");

            const query = next.toString();
            const url = query ? `${pathname}?${query}` : pathname;
            const options = { scroll: "page" in changes };

            if (mode === "replace") router.replace(url, options);
            else router.push(url, options);
        },
        [pathname, router, searchParams],
    );

    return { searchParams, update };
}
