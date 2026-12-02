"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";
import { useCreateService, useUpdateService } from "@/hooks/use-admin-services";
import { useServiceCategories as usePublicServiceCategories } from "@/hooks/use-services";
import { applyServerError } from "@/lib/api/form-errors";
import { getErrorMessage } from "@/lib/api/errors";
import { changedFields, emptyFormValues, toFormValues, toServiceInput } from "@/lib/service-form";
import type { Service } from "@/lib/types";
import { serviceSchema, type ServiceFormValues } from "@/lib/validation/service";

export function ServiceFormModal({
    service,
    onClose,
}: {
    service: Service | null;
    onClose: () => void;
}) {
    const createService = useCreateService();
    const updateService = useUpdateService();
    const categories = usePublicServiceCategories();
    const [formError, setFormError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ServiceFormValues>({
        resolver: zodResolver(serviceSchema),
        defaultValues: service ? toFormValues(service) : emptyFormValues(),
    });

    const onSubmit = handleSubmit(async (values) => {
        setFormError(null);
        const input = toServiceInput(values);

        try {
            if (service) {
                const changes = changedFields(service, input);
                if (Object.keys(changes).length > 0) {
                    await updateService.mutateAsync({ id: service.id, input: changes });
                }
            } else {
                await createService.mutateAsync(input);
            }

            onClose();
        } catch (error) {
            setFormError(
                applyServerError(error, setError, {
                    formFields: [
                        "name",
                        "category",
                        "description",
                        "price",
                        "duration_minutes",
                        "is_available",
                    ],
                }),
            );
        }
    });

    const saving = isSubmitting || createService.isPending || updateService.isPending;

    return (
        <Modal
            open
            onClose={onClose}
            title={service ? "Edit service" : "Create service"}
            dismissible={!saving}
            size="lg"
        >
            <form onSubmit={onSubmit} noValidate className="space-y-4">
                {formError && <Alert>{formError}</Alert>}
                {categories.isError && (
                    <Alert>
                        Could not load category suggestions: {getErrorMessage(categories.error)}
                    </Alert>
                )}

                <Input
                    label="Service name"
                    placeholder="e.g. Home Deep Cleaning"
                    maxLength={150}
                    error={errors.name?.message}
                    {...register("name")}
                />
                <Input
                    label="Category"
                    list="service-category-options"
                    placeholder="e.g. Cleaning"
                    maxLength={80}
                    error={errors.category?.message}
                    {...register("category")}
                />
                <datalist id="service-category-options">
                    {(categories.data ?? []).map((category) => (
                        <option key={category} value={category} />
                    ))}
                </datalist>
                <Textarea
                    label="Description"
                    placeholder="Describe what this service includes"
                    rows={4}
                    maxLength={2000}
                    error={errors.description?.message}
                    {...register("description")}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label="Price (Rs.)"
                        type="text"
                        inputMode="decimal"
                        placeholder="1500.00"
                        error={errors.price?.message}
                        {...register("price")}
                    />
                    <Input
                        label="Duration (minutes)"
                        type="number"
                        min="1"
                        max="1440"
                        step="1"
                        placeholder="90"
                        error={errors.duration_minutes?.message}
                        {...register("duration_minutes")}
                    />
                </div>

                <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                        type="checkbox"
                        className="size-4 accent-indigo-700"
                        {...register("is_available")}
                    />
                    Available for booking
                </label>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" loading={saving}>
                        {service ? "Save changes" : "Create service"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
