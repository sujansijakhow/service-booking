import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/states";

export default function NotFound() {
    return (
        <Container className="py-16">
            <EmptyState
                title="Page not found"
                description="The page you are looking for does not exist."
                action={<ButtonLink href="/services">Browse services</ButtonLink>}
            />
        </Container>
    );
}
