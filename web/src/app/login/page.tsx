"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { login } from "@/lib/api";
import { useAuth, useI18n } from "@/components/Providers";
import { AuthShell, authLinkClass } from "@/components/AuthShell";
import { ErrorNote, FieldLabel, SubmitButton } from "@/components/AuthFormBits";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const auth = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError("");
    try {
      const res = await login(values.email.trim(), values.password);
      auth.setSession(res.email, res.role, res.access_token, res.full_name, res.refresh_token);
      router.push(res.role === "admin" || res.role === "super_admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Sign-in failed");
    }
  }

  return (
    <AuthShell
      title={t("signIn")}
      subtitle={t("product")}
      footer={
        <div className="space-y-1.5">
          <p>
            {t("noAccount")}{" "}
            <Link href="/register" className={authLinkClass}>
              {t("register")}
            </Link>
          </p>
          <p>
            <Link href="/forgot-password" className="text-navy/60 hover:text-navy underline">
              Forgot password?
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <FieldLabel htmlFor="login-email">{t("email")}</FieldLabel>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className="input-base"
            placeholder="admin@legal.et"
            {...register("email")}
          />
          {errors.email && <p className="mt-1 text-xs text-clay">{errors.email.message}</p>}
        </div>

        <div>
          <FieldLabel htmlFor="login-password">{t("password")}</FieldLabel>
          <div className="relative">
            <input
              id="login-password"
              type={showPw ? "text" : "password"}
              autoComplete="current-password"
              className="input-base pr-16"
              placeholder="••••••••"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-navy/50 hover:text-navy"
            >
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-clay">{errors.password.message}</p>}
        </div>

        {serverError && <ErrorNote>{serverError}</ErrorNote>}

        <SubmitButton loading={isSubmitting}>{t("signIn")}</SubmitButton>
      </form>
    </AuthShell>
  );
}
