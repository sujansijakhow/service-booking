"use client";

import { useCallback } from "react";

import { SearchBox } from "@/components/ui/search-box";
import { useListingFilters } from "@/hooks/use-listing-filters";

export function ServiceSearch() {
    const { filters, setFilters } = useListingFilters();

    const onSearch = useCallback(
        (search: string) => setFilters({ search }, "replace"),
        [setFilters],
    );

    return (
        <SearchBox
            label="Search services"
            placeholder="Search by name or description"
            value={filters.search}
            onSearch={onSearch}
        />
    );
}
