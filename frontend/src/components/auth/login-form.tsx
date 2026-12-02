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
import { loginSchema, type LoginValues } from "@/lib/validation/auth";
import { useAuth } from "@/providers/auth-provider";

export function LoginForm() {
    const { login } = useAuth();
    const [formError, setFormError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = handleSubmit(async (values) => {
        setFormError(null);

        try {
            await login(values);
        } catch (error) {
            setFormError(applyServerError(error, setError, { formFields: ["email", "password"] }));
        }
    });

    return (
        <AuthCard
            title="Log in"
            subtitle="Welcome back to ServiceBook."
            footer={
                <>
                    No account?{" "}
                    <Link
                        href="/register"
                        className="cursor-pointer font-medium text-indigo-600 hover:underline"
                    >
                        Register
                    </Link>
                </>
            }
        >
            <form onSubmit={onSubmit} noValidate className="space-y-4">
                {formError && <Alert>{formError}</Alert>}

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
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    error={errors.password?.message}
                    {...register("password")}
                />

                <Button type="submit" fullWidth loading={isSubmitting}>
                    Log in
                </Button>
            </form>
        </AuthCard>
    );
}
