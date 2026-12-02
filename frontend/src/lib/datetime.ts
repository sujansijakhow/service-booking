export const DISPLAY_TIME_ZONE = "Asia/Kathmandu";

const NEPAL_OFFSET = "+05:45";
const MIN_LEAD_MS = 60 * 60 * 1000;
const MAX_ADVANCE_MS = 365 * 24 * 60 * 60 * 1000;
const DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function partsOf(date: Date, options: Intl.DateTimeFormatOptions): Record<string, string> {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: DISPLAY_TIME_ZONE,
        ...options,
    }).formatToParts(date);

    return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function toNepalInputValue(date: Date): string {
    const parts = partsOf(date, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    });

    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function minBookingInputValue(): string {
    return toNepalInputValue(new Date(Date.now() + MIN_LEAD_MS));
}

export function nepalInputToDate(value: string): Date {
    const withSeconds = value.length === 16 ? `${value}:00` : value;
    return new Date(`${withSeconds}${NEPAL_OFFSET}`);
}

export function isDateInput(value: string): boolean {
    if (!DATE_INPUT_PATTERN.test(value)) return false;

    const [year, month, day] = value.split("-").map(Number);
    if (year < 2000 || year > 2100) return false;

    const date = new Date(Date.UTC(year, month - 1, day));
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

export function nepalDayStartIso(value: string, plusDays = 0): string {
    const [year, month, day] = value.split("-").map(Number);
    const shifted = new Date(Date.UTC(year, month - 1, day + plusDays));

    return nepalInputToDate(`${shifted.toISOString().slice(0, 10)}T00:00`).toISOString();
}

export function validateBookingTime(value: string): string | null {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
        return "Enter a valid date and time";
    }

    const date = nepalInputToDate(value);
    if (Number.isNaN(date.getTime()) || toNepalInputValue(date) !== value) {
        return "Enter a valid date and time";
    }

    const now = Date.now();
    if (date.getTime() < now + MIN_LEAD_MS) return "Choose a time at least 1 hour from now";
    if (date.getTime() > now + MAX_ADVANCE_MS) return "Bookings can be made up to a year ahead";

    return null;
}

export function formatDateTime(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";

    const parts = partsOf(date, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });

    return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year} · ${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
}
