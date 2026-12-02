import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ServiceCard } from "@/components/services/service-card";
import { makeService } from "@/test/factories";

describe("ServiceCard", () => {
    it("shows the key facts and links to the detail page", () => {
        render(
            <ServiceCard
                service={makeService({
                    id: 7,
                    name: "Pipe Leak Repair",
                    category: "Plumbing",
                    price: "900.00",
                    duration_minutes: 90,
                })}
            />,
        );

        expect(screen.getByRole("heading", { name: "Pipe Leak Repair" })).toBeInTheDocument();
        expect(screen.getByText("Rs. 900")).toBeInTheDocument();
        expect(screen.getByText("1 hr 30 min")).toBeInTheDocument();
        expect(screen.getByText("Plumbing")).toBeInTheDocument();
        expect(screen.getByText("Available")).toBeInTheDocument();
        expect(
            screen.getByRole("link", { name: "View details for Pipe Leak Repair" }),
        ).toHaveAttribute("href", "/services/7");
    });

    it("marks an unavailable service", () => {
        render(<ServiceCard service={makeService({ is_available: false })} />);

        expect(screen.getByText("Unavailable")).toBeInTheDocument();
        expect(screen.queryByText("Available")).not.toBeInTheDocument();
    });
});
