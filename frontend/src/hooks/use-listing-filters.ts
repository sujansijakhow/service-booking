"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import { parseFilters, toSearchParams, type ListingFilters } from "@/lib/service-filters";

export function useListingFilters() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const filters = useMemo(
        () => parseFilters(new URLSearchParams(searchParams.toString())),
        [searchParams],
    );

    const setFilters = useCallback(
        (changes: Partial<ListingFilters>, mode: "push" | "replace" = "push") => {
            const next = { ...filters, ...changes };

            if (changes.page === undefined) next.page = 1;

            const query = toSearchParams(next).toString();
            const url = query ? `${pathname}?${query}` : pathname;
            const options = { scroll: changes.page !== undefined };

            if (mode === "replace") router.replace(url, options);
            else router.push(url, options);
        },
        [filters, pathname, router],
    );

    const clearFilters = useCallback(() => {
        router.push(pathname, { scroll: false });
    }, [pathname, router]);

    return { filters, setFilters, clearFilters };
}
