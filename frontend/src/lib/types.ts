export type UserRole = "CUSTOMER" | "ADMIN";

export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface User {
    id: number;
    email: string;
    full_name: string;
    role: UserRole;
    is_active: boolean;
    created_at: string;
}

export interface UserSummary {
    id: number;
    email: string;
    full_name: string;
}

export interface TokenPair {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
}

export interface Service {
    id: number;
    name: string;
    description: string;
    category: string;
    /** Decimal string such as "49.99", so money never passes through floats */
    price: string;
    duration_minutes: number;
    is_available: boolean;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface ServiceSummary {
    id: number;
    name: string;
    category: string;
    duration_minutes: number;
}

export interface Booking {
    id: number;
    user_id: number;
    service_id: number;
    scheduled_at: string;
    status: BookingStatus;
    contact_phone: string;
    address: string;
    notes: string | null;
    total_price: string;
    created_at: string;
    updated_at: string;
    service: ServiceSummary;
    can_cancel: boolean;
}

export interface AdminBooking extends Omit<Booking, "can_cancel"> {
    user: UserSummary;
    allowed_transitions: BookingStatus[];
}

export interface Page<T> {
    items: T[];
    total: number;
    page: number;
    page_size: number;
    pages: number;
}
