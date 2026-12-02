import type { ServiceInput, ServiceUpdateInput } from "@/lib/api/admin-services";
import type { Service } from "@/lib/types";
import type { ServiceFormValues } from "@/lib/validation/service";

export function emptyFormValues(): ServiceFormValues {
    return {
        name: "",
        category: "",
        description: "",
        price: "",
        duration_minutes: "",
        is_available: true,
    };
}

export function toFormValues(service: Service): ServiceFormValues {
    return {
        name: service.name,
        category: service.category,
        description: service.description,
        price: service.price,
        duration_minutes: String(service.duration_minutes),
        is_available: service.is_available,
    };
}

export function toServiceInput(values: ServiceFormValues): ServiceInput {
    return {
        name: values.name,
        category: values.category,
        description: values.description,
        price: values.price,
        duration_minutes: Number(values.duration_minutes),
        is_available: values.is_available,
    };
}

export function changedFields(service: Service, next: ServiceInput): ServiceUpdateInput {
    const changes: ServiceUpdateInput = {};

    if (next.name !== service.name) changes.name = next.name;
    if (next.category !== service.category) changes.category = next.category;
    if (next.description !== service.description) changes.description = next.description;
    if (Number(next.price) !== Number(service.price)) changes.price = next.price;
    if (next.duration_minutes !== service.duration_minutes) {
        changes.duration_minutes = next.duration_minutes;
    }
    if (next.is_available !== service.is_available) changes.is_available = next.is_available;

    return changes;
}
