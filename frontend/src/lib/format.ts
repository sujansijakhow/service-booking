const CURRENCY_LABEL = "Rs.";

export function formatPrice(price: string): string {
    const value = Number(price);
    const formatted = value.toLocaleString("en-IN", {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    });

    return `${CURRENCY_LABEL} ${formatted}`;
}

export function formatDuration(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) return `${minutes} min`;
    if (minutes === 0) return hours === 1 ? "1 hr" : `${hours} hrs`;
    return `${hours} hr ${minutes} min`;
}

export function durationChip(totalMinutes: number): { value: string; unit: string } {
    if (totalMinutes < 60) return { value: String(totalMinutes), unit: "MIN" };

    const hours = totalMinutes / 60;
    const value = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);

    return { value, unit: hours === 1 ? "HR" : "HRS" };
}
