"use client";

import { useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { useServiceCategories } from "@/hooks/use-services";
import { getErrorMessage } from "@/lib/api/errors";
import { PRICE_PATTERN, SORT_OPTIONS, type ListingFilters } from "@/lib/service-filters";

export function ServiceFilterBar({
    filters,
    onChange,
}: {
    filters: ListingFilters;
    onChange: (changes: Partial<ListingFilters>) => void;
}) {
    const categories = useServiceCategories();
    const [category, setCategory] = useState(filters.category);
    const [sort, setSort] = useState(filters.sort);
    const [minPrice, setMinPrice] = useState(filters.minPrice);
    const [maxPrice, setMaxPrice] = useState(filters.maxPrice);
    const [availableOnly, setAvailableOnly] = useState(filters.availableOnly);
    const [priceError, setPriceError] = useState<string | null>(null);

    const knownCategories = categories.data ?? [];
    const options =
        category && !knownCategories.includes(category)
            ? [category, ...knownCategories]
            : knownCategories;

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const lowest = minPrice.trim();
        const highest = maxPrice.trim();

        if ((lowest && !PRICE_PATTERN.test(lowest)) || (highest && !PRICE_PATTERN.test(highest))) {
            setPriceError("Enter prices as plain numbers, for example 1500");
            return;
        }

        if (lowest && highest && Number(lowest) > Number(highest)) {
            setPriceError("The minimum price cannot be higher than the maximum");
            return;
        }

        setPriceError(null);
        onChange({
            category,
            sort,
            minPrice: lowest,
            maxPrice: highest,
            availableOnly,
        });
    }

    return (
        <>
            <form onSubmit={handleSubmit} noValidate className="flex flex-wrap items-end gap-2">
                <div className="min-w-[130px] flex-[1_1_150px]">
                    <Select
                        label="Category"
                        labelClassName="text-[13px] font-semibold text-slate-700"
                        value={category}
                        className="h-12 min-h-12 rounded-xl border-slate-300 px-3 py-2.5"
                        onChange={(event) => setCategory(event.target.value)}
                    >
                        <option value="">All categories</option>
                        {options.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </Select>
                </div>

                <fieldset className="min-w-[160px] flex-[1.15_1_170px]">
                    <legend className="mb-1.5 block text-[13px] font-semibold text-slate-700">
                        Price range
                    </legend>
                    <div className="flex h-12 items-center gap-2">
                        <div className="min-w-0 flex-1">
                            <Input
                                label="Minimum price"
                                labelHidden
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Min"
                                className="h-12 min-h-12 rounded-xl border-slate-300 px-3 py-2.5"
                                value={minPrice}
                                aria-invalid={priceError ? true : undefined}
                                aria-describedby={priceError ? "price-range-error" : undefined}
                                onChange={(event) => setMinPrice(event.target.value)}
                            />
                        </div>
                        <span className="text-sm text-slate-500" aria-hidden="true">
                            –
                        </span>
                        <div className="min-w-0 flex-1">
                            <Input
                                label="Maximum price"
                                labelHidden
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Max"
                                className="h-12 min-h-12 rounded-xl border-slate-300 px-3 py-2.5"
                                value={maxPrice}
                                aria-invalid={priceError ? true : undefined}
                                aria-describedby={priceError ? "price-range-error" : undefined}
                                onChange={(event) => setMaxPrice(event.target.value)}
                            />
                        </div>
                    </div>
                    {priceError && (
                        <p
                            id="price-range-error"
                            role="alert"
                            className="mt-1 text-xs text-red-700"
                        >
                            {priceError}
                        </p>
                    )}
                </fieldset>

                <div className="min-w-[135px] flex-[1_1_150px]">
                    <Select
                        label="Sort by"
                        labelClassName="text-[13px] font-semibold text-slate-700"
                        value={sort}
                        className="h-12 min-h-12 rounded-xl border-slate-300 px-3 py-2.5"
                        onChange={(event) => setSort(event.target.value)}
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </Select>
                </div>

                <label className="flex h-12 min-w-[120px] flex-[0_1_140px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-300 px-3 text-[13px] font-semibold text-slate-700 has-[:focus-visible]:border-indigo-700 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-0 has-[:focus-visible]:outline-[#C7D2FE]">
                    Available only
                    <span className="relative inline-flex h-6 w-11 shrink-0">
                        <input
                            type="checkbox"
                            className="peer sr-only"
                            checked={availableOnly}
                            onChange={(event) => setAvailableOnly(event.target.checked)}
                        />
                        <span
                            aria-hidden="true"
                            className="absolute inset-0 cursor-pointer rounded-full border border-transparent bg-slate-300 transition-colors peer-checked:bg-indigo-700 peer-focus-visible:border-indigo-700 peer-focus-visible:outline-3 peer-focus-visible:outline-[#C7D2FE] before:absolute before:top-1 before:left-1 before:size-4 before:rounded-full before:bg-white before:transition-transform peer-checked:before:translate-x-5"
                        />
                    </span>
                </label>

                <Button
                    type="submit"
                    className="h-12 min-h-12 rounded-xl border-[#4338CA] bg-[#4338CA] px-4 text-sm font-semibold text-white hover:border-[#3730A3] hover:bg-[#3730A3] focus-visible:border-[#4338CA]"
                >
                    Apply filters
                </Button>
            </form>

            {categories.isError && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Alert>{getErrorMessage(categories.error)}</Alert>
                    <Button variant="secondary" size="sm" onClick={() => void categories.refetch()}>
                        Retry categories
                    </Button>
                </div>
            )}
        </>
    );
}
