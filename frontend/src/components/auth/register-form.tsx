"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthCard } from "@/components/auth/auth-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { applyServerError } from "@/lib/api/form-errors";
import { registerSchema, type RegisterValues } from "@/lib/validation/auth";
import { useAuth } from "@/providers/auth-provider";

export function RegisterForm() {
    const { register: registerUser } = useAuth();
    const [formError, setFormError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: { full_name: "", email: "", password: "", confirm_password: "" },
    });

    const onSubmit = handleSubmit(async (values) => {
        setFormError(null);

        try {
            await registerUser({
                full_name: values.full_name,
                email: values.email,
                password: values.password,
            });
        } catch (error) {
            setFormError(
                applyServerError(error, setError, {
                    formFields: ["full_name", "email", "password"],
                    codes: { email_taken: "email" },
                }),
            );
        }
    });

    return (
        <AuthCard
            title="Create your account"
            subtitle="Book services and track your orders in one place."
            footer={
                <>
                    Already have an account?{" "}
                    <Link
                        href="/login"
                        className="cursor-pointer font-medium text-indigo-600 hover:underline"
                    >
                        Log in
                    </Link>
                </>
            }
        >
            <form onSubmit={onSubmit} noValidate className="space-y-4">
                {formError && <Alert>{formError}</Alert>}

                <Input
                    label="Full name"
                    autoComplete="name"
                    placeholder="Your full name"
                    error={errors.full_name?.message}
                    {...register("full_name")}
                />
                <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    error={errors.email?.message}
                    {...register("email")}
                />
                <Input
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Create a password"
                    hint="At least 8 characters, with a letter and a number."
                    error={errors.password?.message}
                    {...register("password")}
                />
                <Input
                    label="Confirm password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    error={errors.confirm_password?.message}
                    {...register("confirm_password")}
                />

                <Button type="submit" fullWidth loading={isSubmitting}>
                    Create account
                </Button>
            </form>
        </AuthCard>
    );
}
