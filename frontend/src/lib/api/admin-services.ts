import { apiRequest } from "@/lib/api/client";
import type { ServiceListParams } from "@/lib/api/services";
import type { Page, Service } from "@/lib/types";

export interface AdminServiceListParams extends ServiceListParams {
    is_active?: boolean;
}

export interface ServiceInput {
    name: string;
    description: string;
    category: string;
    price: string;
    duration_minutes: number;
    is_available: boolean;
}

export type ServiceUpdateInput = Partial<ServiceInput> & { is_active?: boolean };

export const adminServicesApi = {
    list: (params: AdminServiceListParams, signal?: AbortSignal) =>
        apiRequest<Page<Service>>("/admin/services", { query: { ...params }, signal }),

    create: (input: ServiceInput) =>
        apiRequest<Service>("/admin/services", { method: "POST", body: input }),

    update: (serviceId: number, input: ServiceUpdateInput) =>
        apiRequest<Service>(`/admin/services/${serviceId}`, { method: "PATCH", body: input }),

    deactivate: (serviceId: number) =>
        apiRequest<void>(`/admin/services/${serviceId}`, { method: "DELETE" }),
};
