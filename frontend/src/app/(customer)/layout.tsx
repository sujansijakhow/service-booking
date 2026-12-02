import { RequireAuth } from "@/components/layout/auth-guards";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
    return <RequireAuth role="CUSTOMER">{children}</RequireAuth>;
}
