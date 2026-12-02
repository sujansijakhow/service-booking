import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    adminServicesApi,
    type AdminServiceListParams,
    type ServiceUpdateInput,
} from "@/lib/api/admin-services";
import { serviceKeys } from "@/hooks/use-services";

export const adminServiceKeys = {
    all: ["admin", "services"] as const,
    list: (params: AdminServiceListParams) => ["admin", "services", "list", params] as const,
};

export function useAdminServices(params: AdminServiceListParams) {
    return useQuery({
        queryKey: adminServiceKeys.list(params),
        queryFn: ({ signal }) => adminServicesApi.list(params, signal),
        placeholderData: keepPreviousData,
    });
}

function useRefreshServices() {
    const queryClient = useQueryClient();

    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: adminServiceKeys.all }),
            queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
        ]);
}

export function useCreateService() {
    const refresh = useRefreshServices();

    return useMutation({
        mutationFn: adminServicesApi.create,
        onSuccess: () => refresh(),
    });
}

export function useUpdateService() {
    const refresh = useRefreshServices();

    return useMutation({
        mutationFn: ({ id, input }: { id: number; input: ServiceUpdateInput }) =>
            adminServicesApi.update(id, input),
        onSuccess: () => refresh(),
    });
}

export function useDeactivateService() {
    const refresh = useRefreshServices();

    return useMutation({
        mutationFn: (serviceId: number) => adminServicesApi.deactivate(serviceId),
        onSuccess: () => refresh(),
    });
}
