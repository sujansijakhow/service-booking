import { GuestOnly } from "@/components/layout/auth-guards";
import { Container } from "@/components/ui/container";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <GuestOnly>
            <Container className="py-14">{children}</Container>
        </GuestOnly>
    );
}
