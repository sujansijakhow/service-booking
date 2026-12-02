import { z } from "zod";

const email = z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
    email,
    password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
    .object({
        full_name: z
            .string()
            .trim()
            .min(2, "Enter your full name")
            .max(120, "Name must be 120 characters or fewer"),
        email,
        password: z
            .string()
            .min(8, "Use at least 8 characters")
            .max(128, "Use 128 characters or fewer")
            .regex(/\p{L}/u, "Include at least one letter")
            .regex(/\d/, "Include at least one number"),
        confirm_password: z.string().min(1, "Confirm your password"),
    })
    .refine((values) => values.password === values.confirm_password, {
        path: ["confirm_password"],
        message: "Passwords do not match",
    });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
