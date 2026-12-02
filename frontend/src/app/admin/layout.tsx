import { RequireAuth } from "@/components/layout/auth-guards";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return <RequireAuth role="ADMIN">{children}</RequireAuth>;
}
