"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { ListingSkeleton } from "@/components/services/listing-skeleton";
import { ServiceCard } from "@/components/services/service-card";
import { ServiceFilterBar } from "@/components/services/service-filter-bar";
import { ServiceSearch } from "@/components/services/service-search";
import { formatPrice } from "@/lib/format";
import { useListingFilters } from "@/hooks/use-listing-filters";
import { useServices } from "@/hooks/use-services";
import { getErrorMessage } from "@/lib/api/errors";
import {
    SORT_OPTIONS,
    hasActiveFilters,
    toApiParams,
    type ListingFilters,
} from "@/lib/service-filters";
import { cn } from "@/lib/utils";

interface ActiveFilterChip {
    key: string;
    name: string;
    label: string;
    changes: Partial<ListingFilters>;
}

function getActiveFilterChips(filters: ListingFilters): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];

    if (filters.search) {
        chips.push({
            key: "search",
            name: "Search",
            label: `Search: ${filters.search}`,
            changes: { search: "" },
        });
    }

    if (filters.category) {
        chips.push({
            key: "category",
            name: "Category",
            label: `Category: ${filters.category}`,
            changes: { category: "" },
        });
    }

    if (filters.minPrice || filters.maxPrice) {
        const range = [
            filters.minPrice ? formatPrice(filters.minPrice) : "Any",
            filters.maxPrice ? formatPrice(filters.maxPrice) : "Any",
        ];
        chips.push({
            key: "price",
            name: "Price range",
            label: `Price: ${range[0]} – ${range[1]}`,
            changes: { minPrice: "", maxPrice: "" },
        });
    }

    if (filters.availableOnly) {
        chips.push({
            key: "available",
            name: "Available only",
            label: "Available only",
            changes: { availableOnly: false },
        });
    }

    if (filters.sort !== "name") {
        const selectedSort = SORT_OPTIONS.find((option) => option.value === filters.sort);
        if (selectedSort) {
            chips.push({
                key: "sort",
                name: "Sort by",
                label: `Sort: ${selectedSort.label}`,
                changes: { sort: "name" },
            });
        }
    }

    return chips;
}

export function ServiceListing() {
    const { filters, setFilters, clearFilters } = useListingFilters();
    const query = useServices(toApiParams(filters));
    const sortLabel = SORT_OPTIONS.find((option) => option.value === filters.sort)?.label;
    const activeFilterChips = getActiveFilterChips(filters);

    function renderResults() {
        if (query.isPending) return <ListingSkeleton />;

        if (query.isError) {
            return (
                <div className="mt-8">
                    <ErrorState
                        message={getErrorMessage(query.error)}
                        onRetry={() => void query.refetch()}
                    />
                </div>
            );
        }

        const { items, total, page, pages } = query.data;

        if (items.length === 0) {
            if (total > 0) {
                return (
                    <div className="mt-8">
                        <EmptyState
                            title="No services on this page"
                            action={
                                <Button onClick={() => setFilters({ page: 1 })}>
                                    Go to the first page
                                </Button>
                            }
                        />
                    </div>
                );
            }

            return (
                <div className="mt-8">
                    {hasActiveFilters(filters) ? (
                        <EmptyState
                            title="No services match your search"
                            description="Try a different search term or remove some filters."
                            action={<Button onClick={clearFilters}>Clear filters</Button>}
                        />
                    ) : (
                        <EmptyState
                            title="No services available yet"
                            description="Please check back soon."
                        />
                    )}
                </div>
            );
        }

        return (
            <>
                {!hasActiveFilters(filters) && (
                    <div className="mt-7 mb-4 flex justify-between text-[13px] text-slate-500">
                        <p aria-live="polite">
                            Showing {items.length} of {total} {total === 1 ? "service" : "services"}
                        </p>
                        <p>Sorted by {sortLabel?.toLowerCase()}</p>
                    </div>
                )}

                <div
                    aria-busy={query.isPlaceholderData}
                    className={cn(
                        "grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5 transition-opacity",
                        hasActiveFilters(filters) && "mt-4",
                        query.isPlaceholderData && "opacity-60",
                    )}
                >
                    {items.map((service) => (
                        <ServiceCard key={service.id} service={service} />
                    ))}
                </div>

                <Pagination
                    page={page}
                    pages={pages}
                    onPageChange={(nextPage) => setFilters({ page: nextPage })}
                />
            </>
        );
    }

    return (
        <>
            <Card className="mt-8 space-y-4 rounded-[20px] border-slate-200 p-5 shadow-sm">
                <ServiceSearch />
                <ServiceFilterBar
                    key={`${filters.category}|${filters.sort}|${filters.minPrice}|${filters.maxPrice}|${filters.availableOnly}`}
                    filters={filters}
                    onChange={setFilters}
                />
            </Card>
            {activeFilterChips.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-1 text-sm font-semibold text-slate-700">
                            Active filters
                        </span>
                        {activeFilterChips.map((filter) => (
                            <span
                                key={filter.key}
                                className="inline-flex min-h-11 items-center gap-1 rounded-full bg-indigo-100 pl-3 text-xs font-medium text-indigo-900"
                            >
                                <span className="max-w-56 truncate">{filter.label}</span>
                                <button
                                    type="button"
                                    aria-label={`Remove ${filter.name} filter`}
                                    onClick={() => setFilters(filter.changes)}
                                    className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:border-indigo-700 focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-[#C7D2FE]"
                                >
                                    <svg
                                        aria-hidden="true"
                                        viewBox="0 0 20 20"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        className="size-3.5"
                                    >
                                        <path d="m5 5 10 10M15 5 5 15" />
                                    </svg>
                                </button>
                            </span>
                        ))}
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="min-h-11 cursor-pointer px-2 text-sm font-medium text-indigo-700 hover:underline focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-[#C7D2FE]"
                        >
                            Clear all
                        </button>
                    </div>
                    <p className="text-sm text-slate-600">
                        Showing {query.data?.total ?? 0}{" "}
                        {(query.data?.total ?? 0) === 1 ? "service" : "services"}
                    </p>
                </div>
            )}
            {renderResults()}
        </>
    );
}
