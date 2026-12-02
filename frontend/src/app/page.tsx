import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/form-controls";

export default function HomePage() {
    return (
        <Container className="py-16">
            <Card className="max-w-md space-y-4 p-8">
                <p className="text-xs font-bold tracking-[0.08em] text-indigo-600">UI KIT</p>
                <h1 className="text-3xl leading-tight font-bold">ServiceBook</h1>
                <Input label="Search services" placeholder="Search by name" />
                <Alert>Invalid email or password</Alert>
                <div className="flex flex-wrap gap-2">
                    <Badge tone="green">Available</Badge>
                    <Badge tone="amber">Pending</Badge>
                    <Badge tone="red">Unavailable</Badge>
                    <Badge tone="indigo">Confirmed</Badge>
                    <Badge tone="sky">In progress</Badge>
                    <Badge tone="slate">Cancelled</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button>Primary</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="danger">Cancel</Button>
                    <Button loading>Saving</Button>
                    <ButtonLink href="/" variant="secondary" size="sm">
                        Small link
                    </ButtonLink>
                </div>
            </Card>
        </Container>
    );
}
