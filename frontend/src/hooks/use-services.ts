import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { servicesApi, type ServiceListParams } from "@/lib/api/services";

export const serviceKeys = {
    all: ["services"] as const,
    list: (params: ServiceListParams) => ["services", "list", params] as const,
    categories: ["services", "categories"] as const,
};

export function useServices(params: ServiceListParams) {
    return useQuery({
        queryKey: serviceKeys.list(params),
        queryFn: ({ signal }) => servicesApi.list(params, signal),
        placeholderData: keepPreviousData,
    });
}

export function useServiceCategories() {
    return useQuery({
        queryKey: serviceKeys.categories,
        queryFn: servicesApi.categories,
        staleTime: 5 * 60_000,
    });
}

export function useService(serviceId: number) {
    return useQuery({
        queryKey: ["services", "detail", serviceId] as const,
        queryFn: ({ signal }) => servicesApi.get(serviceId, signal),
    });
}
