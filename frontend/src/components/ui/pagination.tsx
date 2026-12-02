import { Button } from "@/components/ui/button";

export function Pagination({
    page,
    pages,
    onPageChange,
}: {
    page: number;
    pages: number;
    onPageChange: (page: number) => void;
}) {
    if (pages <= 1) return null;

    return (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
            <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                Previous
            </Button>
            <span className="text-sm text-slate-500">
                Page {page} of {pages}
            </span>
            <Button
                variant="secondary"
                disabled={page >= pages}
                onClick={() => onPageChange(page + 1)}
            >
                Next
            </Button>
        </nav>
    );
}
