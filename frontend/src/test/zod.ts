import type { ZodType } from "zod";

export function issuesOf(schema: ZodType, input: unknown): string[] {
    const result = schema.safeParse(input);

    return result.success
        ? []
        : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}
