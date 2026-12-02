import { apiRequest } from "@/lib/api/client";
import type { Page, Service } from "@/lib/types";

export type ServiceSortField = "name" | "price" | "duration_minutes" | "created_at";
export type SortOrder = "asc" | "desc";

export interface ServiceListParams {
    page?: number;
    page_size?: number;
    search?: string;
    category?: string;
    min_price?: string;
    max_price?: string;
    is_available?: boolean;
    sort_by?: ServiceSortField;
    order?: SortOrder;
}

export const servicesApi = {
    list: (params: ServiceListParams, signal?: AbortSignal) =>
        apiRequest<Page<Service>>("/services", { query: { ...params }, auth: false, signal }),

    get: (id: number, signal?: AbortSignal) =>
        apiRequest<Service>(`/services/${id}`, { auth: false, signal }),

    categories: () => apiRequest<string[]>("/services/categories", { auth: false }),
};
