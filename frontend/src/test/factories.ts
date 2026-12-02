import type { Booking, Service, User } from "@/lib/types";

export function makeUser(overrides: Partial<User> = {}): User {
    return {
        id: 1,
        email: "customer@example.com",
        full_name: "Test Customer",
        role: "CUSTOMER",
        is_active: true,
        created_at: "2030-01-01T00:00:00Z",
        ...overrides,
    };
}

export function makeService(overrides: Partial<Service> = {}): Service {
    return {
        id: 1,
        name: "Home Deep Cleaning",
        description: "Top-to-bottom cleaning of every room.",
        category: "Cleaning",
        price: "3500.00",
        duration_minutes: 240,
        is_available: true,
        is_active: true,
        created_at: "2030-01-01T00:00:00Z",
        updated_at: "2030-01-01T00:00:00Z",
        ...overrides,
    };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
    return {
        id: 5,
        user_id: 1,
        service_id: 1,
        scheduled_at: "2030-01-02T04:15:00Z",
        status: "PENDING",
        contact_phone: "+977 9812345678",
        address: "Baneshwor, Kathmandu",
        notes: null,
        total_price: "3500.00",
        created_at: "2030-01-01T00:00:00Z",
        updated_at: "2030-01-01T00:00:00Z",
        service: {
            id: 1,
            name: "Home Deep Cleaning",
            category: "Cleaning",
            duration_minutes: 240,
        },
        can_cancel: true,
        ...overrides,
    };
}
