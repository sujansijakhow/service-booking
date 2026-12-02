"use client";

import { useCallback, useEffect, useState } from "react";

import { Input } from "@/components/ui/form-controls";
import { useListingFilters } from "@/hooks/use-listing-filters";

function SearchBox({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
    const [text, setText] = useState(value);
    const [sent, setSent] = useState(value);
    const [seenUrlValue, setSeenUrlValue] = useState(value);

    if (value !== seenUrlValue) {
        setSeenUrlValue(value);

        if (value !== sent) {
            setText(value);
            setSent(value);
        }
    }

    useEffect(() => {
        const trimmed = text.trim();
        if (trimmed === sent) return;

        const timer = setTimeout(() => {
            setSent(trimmed);
            onSearch(trimmed);
        }, 300);

        return () => clearTimeout(timer);
    }, [text, sent, onSearch]);

    return (
        <div className="relative">
            <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500"
            >
                <circle cx="11" cy="11" r="7" />
                <path d="m16 16 4 4" />
            </svg>
            <Input
                label="Search services"
                labelHidden
                type="search"
                placeholder="Search services by name or description"
                autoComplete="off"
                maxLength={100}
                className="h-14 min-h-14 rounded-[14px] border-slate-200 bg-slate-50 py-2 pl-11 text-sm"
                value={text}
                onChange={(event) => setText(event.target.value)}
            />
        </div>
    );
}

export function ServiceSearch() {
    const { filters, setFilters } = useListingFilters();

    const onSearch = useCallback(
        (search: string) => setFilters({ search }, "replace"),
        [setFilters],
    );

    return <SearchBox value={filters.search} onSearch={onSearch} />;
}
