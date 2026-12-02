"use client";

import { useMemo, useState } from "react";

import { ServiceFormModal } from "@/components/admin/service-form-modal";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/form-controls";
import { Pagination } from "@/components/ui/pagination";
import { SearchBox } from "@/components/ui/search-box";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TableSkeleton, Td, Th } from "@/components/ui/table";
import { useUrlParams } from "@/hooks/use-url-params";
import {
    useAdminServices,
    useDeactivateService,
    useUpdateService,
} from "@/hooks/use-admin-services";
import { getErrorMessage } from "@/lib/api/errors";
import { parseAdminServiceFilters, toAdminServiceApiParams } from "@/lib/admin-service-filters";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";

export function AdminServicesPage() {
    const { searchParams, update } = useUrlParams();
    const filters = useMemo(
        () => parseAdminServiceFilters(new URLSearchParams(searchParams.toString())),
        [searchParams],
    );
    const services = useAdminServices(toAdminServiceApiParams(filters));
    const deactivateService = useDeactivateService();
    const updateService = useUpdateService();
    const [formOpen, setFormOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [serviceToDeactivate, setServiceToDeactivate] = useState<Service | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    function openCreateForm() {
        setEditingService(null);
        setFormOpen(true);
    }

    function openEditForm(service: Service) {
        setEditingService(service);
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
    }

    function closeDeactivateDialog() {
        if (deactivateService.isPending) return;
        deactivateService.reset();
        setServiceToDeactivate(null);
    }

    function confirmDeactivation() {
        if (!serviceToDeactivate) return;

        deactivateService.mutate(serviceToDeactivate.id, {
            onSuccess: () => {
                if (
                    filters.page > 1 &&
                    services.data?.items.length === 1 &&
                    services.data.total > 1
                ) {
                    update({ page: String(filters.page - 1) }, "replace");
                }
                setServiceToDeactivate(null);
            },
        });
    }

    async function reactivateService(service: Service) {
        setActionError(null);
        try {
            await updateService.mutateAsync({ id: service.id, input: { is_active: true } });
        } catch (error) {
            setActionError(getErrorMessage(error));
        }
    }

    function renderServices() {
        if (services.isPending) return <TableSkeleton />;

        if (services.isError) {
            return (
                <ErrorState
                    message={getErrorMessage(services.error)}
                    onRetry={() => void services.refetch()}
                />
            );
        }

        if (services.data.items.length === 0) {
            return (
                <EmptyState
                    title="No services found"
                    description={
                        filters.search || filters.status !== "all"
                            ? "Try changing the search or status filter."
                            : "Create a service to make it available in the catalog."
                    }
                    action={
                        !filters.search && filters.status === "all" ? (
                            <Button onClick={openCreateForm}>Create service</Button>
                        ) : undefined
                    }
                />
            );
        }

        return (
            <>
                <Table caption="Admin services">
                    <thead>
                        <tr>
                            <Th className="w-16">S.N</Th>
                            <Th>Service</Th>
                            <Th>Category</Th>
                            <Th>Price</Th>
                            <Th>Duration</Th>
                            <Th>Availability</Th>
                            <Th>Status</Th>
                            <Th>Actions</Th>
                        </tr>
                    </thead>
                    <tbody>
                        {services.data.items.map((service, index) => {
                            const reactivating =
                                updateService.isPending &&
                                updateService.variables?.id === service.id;

                            return (
                                <tr key={service.id}>
                                    <Td>
                                        {(services.data.page - 1) * services.data.page_size +
                                            index +
                                            1}
                                    </Td>
                                    <Td>
                                        <p className="font-semibold">{service.name}</p>
                                        <p className="mt-1 line-clamp-2 max-w-sm text-xs text-slate-500">
                                            {service.description}
                                        </p>
                                    </Td>
                                    <Td>{service.category}</Td>
                                    <Td className="whitespace-nowrap">
                                        {formatPrice(service.price)}
                                    </Td>
                                    <Td className="whitespace-nowrap">
                                        {formatDuration(service.duration_minutes)}
                                    </Td>
                                    <Td>{service.is_available ? "Available" : "Unavailable"}</Td>
                                    <Td>
                                        <span
                                            className={
                                                service.is_active
                                                    ? "rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700"
                                                    : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                                            }
                                        >
                                            {service.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </Td>
                                    <Td>
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                className="size-9 min-h-9 p-0"
                                                onClick={() => openEditForm(service)}
                                                aria-label={`Edit ${service.name}`}
                                                title={`Edit ${service.name}`}
                                            >
                                                <svg
                                                    aria-hidden="true"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="1.8"
                                                    className="size-4"
                                                >
                                                    <path d="m16 4 4 4" />
                                                    <path d="M4 20h4l11-11a2.1 2.1 0 0 0-4-4L4 16v4Z" />
                                                </svg>
                                            </Button>
                                            {service.is_active ? (
                                                <Button
                                                    size="sm"
                                                    variant="danger"
                                                    disabled={deactivateService.isPending}
                                                    onClick={() => setServiceToDeactivate(service)}
                                                >
                                                    Deactivate
                                                </Button>
                                            ) : (
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    loading={reactivating}
                                                    disabled={updateService.isPending}
                                                    onClick={() => void reactivateService(service)}
                                                >
                                                    Reactivate
                                                </Button>
                                            )}
                                        </div>
                                    </Td>
                                </tr>
                            );
                        })}
                    </tbody>
                </Table>
                <Pagination
                    page={services.data.page}
                    pages={services.data.pages}
                    onPageChange={(page) => update({ page: String(page) })}
                />
            </>
        );
    }

    return (
        <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl leading-tight font-bold">Services</h1>
                    <p className="mt-1.5 text-sm text-slate-600">
                        Create, update, and manage catalog services.
                    </p>
                </div>
                <Button onClick={openCreateForm}>Create service</Button>
            </div>

            {actionError && (
                <Alert className="mb-4">Could not reactivate service: {actionError}</Alert>
            )}

            <div className="mb-5 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
                <SearchBox
                    label="Search services"
                    placeholder="Search by name or description"
                    value={filters.search}
                    onSearch={(search) => update({ search }, "replace")}
                    inputClassName="h-12 min-h-12"
                />
                <Select
                    label="Status"
                    value={filters.status}
                    className="h-12 min-h-12 rounded-[14px]"
                    onChange={(event) => update({ status: event.target.value }, "replace")}
                >
                    <option value="all">All services</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </Select>
            </div>

            {renderServices()}

            {formOpen && (
                <ServiceFormModal
                    key={editingService?.id ?? "new"}
                    service={editingService}
                    onClose={closeForm}
                />
            )}

            <ConfirmDialog
                open={serviceToDeactivate !== null}
                title="Deactivate service"
                confirmLabel="Deactivate service"
                pending={deactivateService.isPending}
                error={deactivateService.isError ? getErrorMessage(deactivateService.error) : null}
                onConfirm={confirmDeactivation}
                onClose={closeDeactivateDialog}
            >
                <p>
                    Deactivate <strong>{serviceToDeactivate?.name}</strong>? It will no longer
                    appear in the public catalog. Existing bookings will not be affected.
                </p>
            </ConfirmDialog>
        </>
    );
}
