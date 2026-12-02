import type { AdminServiceListParams } from "@/lib/api/admin-services";
import { MAX_PAGE } from "@/lib/service-filters";

export const ADMIN_SERVICES_PAGE_SIZE = 10;

export type ActiveFilter = "all" | "active" | "inactive";

export interface AdminServiceFilters {
    page: number;
    search: string;
    status: ActiveFilter;
}

export function parseAdminServiceFilters(params: URLSearchParams): AdminServiceFilters {
    const page = Number.parseInt(params.get("page") ?? "1", 10);
    const status = params.get("status");

    return {
        page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
        search: (params.get("search") ?? "").slice(0, 100),
        status: status === "active" || status === "inactive" ? status : "all",
    };
}

export function toAdminServiceApiParams(filters: AdminServiceFilters): AdminServiceListParams {
    return {
        page: filters.page,
        page_size: ADMIN_SERVICES_PAGE_SIZE,
        search: filters.search || undefined,
        is_active: filters.status === "all" ? undefined : filters.status === "active",
        sort_by: "created_at",
        order: "desc",
    };
}
