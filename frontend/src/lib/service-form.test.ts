import { describe, expect, it } from "vitest";

import { changedFields, toFormValues, toServiceInput } from "@/lib/service-form";
import { makeService } from "@/test/factories";

describe("service form helpers", () => {
    const service = makeService({ price: "50.00", duration_minutes: 60 });

    it("converts the form's text duration into a number", () => {
        expect(toServiceInput(toFormValues(service)).duration_minutes).toBe(60);
    });

    it("finds nothing to send when nothing changed", () => {
        expect(changedFields(service, toServiceInput(toFormValues(service)))).toEqual({});
    });

    it("treats 50 and 50.00 as the same price", () => {
        const next = toServiceInput({ ...toFormValues(service), price: "50" });

        expect(changedFields(service, next)).toEqual({});
    });

    it("returns only the fields that changed", () => {
        const next = toServiceInput({ ...toFormValues(service), name: "Renamed", price: "75" });

        expect(changedFields(service, next)).toEqual({ name: "Renamed", price: "75" });
    });
});
