import type { Metadata } from "next";
import { Suspense } from "react";

import { ListingSkeleton } from "@/components/services/listing-skeleton";
import { ServiceListing } from "@/components/services/service-listing";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
    return (
        <Container className="max-w-[1200px] pt-10 pb-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                    <p className="mb-2 text-xs font-bold tracking-[0.08em] text-indigo-600">
                        OUR SERVICES
                    </p>
                    <h1 className="text-[44px] leading-[1.1] font-extrabold lg:whitespace-nowrap">
                        Find the right help for your home.
                    </h1>
                    <p className="mt-3 text-[17px] text-slate-600">
                        Browse trusted services and book a time that suits you.
                    </p>
                </div>
            </div>

            <Suspense fallback={<ListingSkeleton />}>
                <ServiceListing />
            </Suspense>
        </Container>
    );
}
