import type { ServiceListParams, ServiceSortField, SortOrder } from "@/lib/api/services";

export const PAGE_SIZE = 9;
export const MAX_PAGE = 10_000;
export const PRICE_PATTERN = /^\d{1,8}(\.\d{1,2})?$/;

export const SORT_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
    sort_by: ServiceSortField;
    order: SortOrder;
}> = [
    { value: "name", label: "Name (A–Z)", sort_by: "name", order: "asc" },
    { value: "price-asc", label: "Price: low to high", sort_by: "price", order: "asc" },
    { value: "price-desc", label: "Price: high to low", sort_by: "price", order: "desc" },
    { value: "duration", label: "Shortest first", sort_by: "duration_minutes", order: "asc" },
    { value: "newest", label: "Newest first", sort_by: "created_at", order: "desc" },
];

const DEFAULT_SORT = "name";

export interface ListingFilters {
    page: number;
    search: string;
    category: string;
    minPrice: string;
    maxPrice: string;
    availableOnly: boolean;
    sort: string;
}

export function parseFilters(params: URLSearchParams): ListingFilters {
    const page = Number.parseInt(params.get("page") ?? "1", 10);
    const sort = params.get("sort") ?? DEFAULT_SORT;
    const minPriceParam = params.get("min_price") ?? "";
    const maxPriceParam = params.get("max_price") ?? "";
    let minPrice = PRICE_PATTERN.test(minPriceParam) ? minPriceParam : "";
    let maxPrice = PRICE_PATTERN.test(maxPriceParam) ? maxPriceParam : "";

    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
        minPrice = "";
        maxPrice = "";
    }

    return {
        page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
        search: (params.get("search") ?? "").slice(0, 100),
        category: (params.get("category") ?? "").slice(0, 80),
        minPrice,
        maxPrice,
        availableOnly: params.get("available") === "true",
        sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : DEFAULT_SORT,
    };
}

export function toSearchParams(filters: ListingFilters): URLSearchParams {
    const params = new URLSearchParams();

    if (filters.search) params.set("search", filters.search);
    if (filters.category) params.set("category", filters.category);
    if (filters.minPrice) params.set("min_price", filters.minPrice);
    if (filters.maxPrice) params.set("max_price", filters.maxPrice);
    if (filters.availableOnly) params.set("available", "true");
    if (filters.sort !== DEFAULT_SORT) params.set("sort", filters.sort);
    if (filters.page > 1) params.set("page", String(filters.page));

    return params;
}

export function toApiParams(filters: ListingFilters): ServiceListParams {
    const sort = SORT_OPTIONS.find((option) => option.value === filters.sort) ?? SORT_OPTIONS[0];

    return {
        page: filters.page,
        page_size: PAGE_SIZE,
        search: filters.search || undefined,
        category: filters.category || undefined,
        min_price: filters.minPrice || undefined,
        max_price: filters.maxPrice || undefined,
        is_available: filters.availableOnly ? true : undefined,
        sort_by: sort.sort_by,
        order: sort.order,
    };
}

export function hasActiveFilters(filters: ListingFilters): boolean {
    return Boolean(
        filters.search ||
        filters.category ||
        filters.minPrice ||
        filters.maxPrice ||
        filters.availableOnly ||
        filters.sort !== DEFAULT_SORT,
    );
}
