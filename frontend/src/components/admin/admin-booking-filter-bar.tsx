"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { BOOKING_STATUSES, isBookingStatus, STATUS_LABEL } from "@/lib/booking-status";
import { hasAdminBookingFilters, type AdminBookingFilters } from "@/lib/admin-booking-filters";
import { isDateInput } from "@/lib/datetime";

function DateFilter({
    label,
    value,
    min,
    max,
    onCommit,
}: {
    label: string;
    value: string;
    min?: string;
    max?: string;
    onCommit: (value: string) => void;
}) {
    const [text, setText] = useState(value);
    const [seenUrlValue, setSeenUrlValue] = useState(value);

    if (value !== seenUrlValue) {
        setSeenUrlValue(value);
        setText(value);
    }

    return (
        <Input
            label={label}
            type="date"
            value={text}
            min={min}
            max={max}
            onChange={(event) => {
                const next = event.target.value;
                setText(next);
                if (next === "" || isDateInput(next)) onCommit(next);
            }}
        />
    );
}

export function AdminBookingFilterBar({
    filters,
    onChange,
    onClear,
}: {
    filters: AdminBookingFilters;
    onChange: (changes: Record<string, string | null | undefined>) => void;
    onClear: () => void;
}) {
    const [rangeError, setRangeError] = useState<string | null>(null);

    function commitFrom(next: string) {
        if (next && filters.to && next > filters.to) {
            setRangeError("The start date cannot be after the end date");
            return;
        }

        setRangeError(null);
        onChange({ from: next || null });
    }

    function commitTo(next: string) {
        if (next && filters.from && next < filters.from) {
            setRangeError("The end date cannot be before the start date");
            return;
        }

        setRangeError(null);
        onChange({ to: next || null });
    }

    return (
        <div className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="w-full sm:w-48">
                <Select
                    label="Status"
                    value={filters.status ?? ""}
                    onChange={(event) => {
                        const value = event.target.value;
                        onChange({ status: isBookingStatus(value) ? value : null });
                    }}
                >
                    <option value="">All statuses</option>
                    {BOOKING_STATUSES.map((status) => (
                        <option key={status} value={status}>
                            {STATUS_LABEL[status]}
                        </option>
                    ))}
                </Select>
            </div>

            <div className="w-full sm:w-44">
                <DateFilter
                    label="From date"
                    value={filters.from}
                    max={filters.to || undefined}
                    onCommit={commitFrom}
                />
            </div>
            <div className="w-full sm:w-44">
                <DateFilter
                    label="To date"
                    value={filters.to}
                    min={filters.from || undefined}
                    onCommit={commitTo}
                />
            </div>

            {hasAdminBookingFilters(filters) && (
                <Button
                    variant="secondary"
                    onClick={() => {
                        setRangeError(null);
                        onClear();
                    }}
                >
                    Clear filters
                </Button>
            )}

            {rangeError && (
                <p role="alert" className="basis-full text-sm text-red-700">
                    {rangeError}
                </p>
            )}
        </div>
    );
}
