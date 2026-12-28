"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { register as registerApi } from "@/lib/api";
import { useAuth, useI18n } from "@/components/Providers";
import { AuthShell, authLinkClass } from "@/components/AuthShell";
import { ErrorNote, FieldLabel, SubmitButton } from "@/components/AuthFormBits";

const registerSchema = z
  .object({
    fullName: z.string().min(2, "Full name must be at least 2 characters.").max(200),
    email: z.string().email("Enter a valid email address."),
    preferredLanguage: z.enum(["en", "am"]),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirm: z.string().min(8, "Confirm your password."),
  })
  .refine((d) => d.password === d.confirm, {
    message: "The passwords do not match.",
    path: ["confirm"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const auth = useAuth();
  const { t, lang } = useI18n();
  const router = useRouter();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { preferredLanguage: lang === "am" ? "am" : "en" },
  });

  async function onSubmit(values: RegisterValues) {
    setServerError("");
    try {
      const res = await registerApi(
        values.fullName,
        values.email.trim(),
        values.password,
        values.preferredLanguage,
      );
      auth.setSession(res.email, res.role, res.access_token, res.full_name, res.refresh_token);
      router.push("/dashboard");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not create account");
    }
  }

  return (
    <AuthShell
      title={t("register")}
      subtitle={t("product")}
      footer={
        <>
          {t("haveAccount")}{" "}
          <Link href="/login" className={authLinkClass}>
            {t("signIn")}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <FieldLabel htmlFor="reg-name">{t("fullName")}</FieldLabel>
          <input id="reg-name" className="input-base" placeholder="Abebe Bekele" {...register("fullName")} />
          {errors.fullName && <p className="mt-1 text-xs text-clay">{errors.fullName.message}</p>}
        </div>

        <div>
          <FieldLabel htmlFor="reg-email">{t("email")}</FieldLabel>
          <input id="reg-email" type="email" className="input-base" placeholder="researcher@ethiolaw.et" {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-clay">{errors.email.message}</p>}
        </div>

        <div>
          <FieldLabel htmlFor="reg-lang">Preferred Language</FieldLabel>
          <select id="reg-lang" className="input-base" {...register("preferredLanguage")}>
            <option value="en">English</option>
            <option value="am">አማርኛ (Amharic)</option>
          </select>
        </div>

        <div>
          <FieldLabel htmlFor="reg-pw">{t("password")}</FieldLabel>
          <input id="reg-pw" type="password" className="input-base" placeholder="At least 8 characters" {...register("password")} />
          {errors.password && <p className="mt-1 text-xs text-clay">{errors.password.message}</p>}
        </div>

        <div>
          <FieldLabel htmlFor="reg-confirm">Confirm Password</FieldLabel>
          <input id="reg-confirm" type="password" className="input-base" placeholder="Repeat password" {...register("confirm")} />
          {errors.confirm && <p className="mt-1 text-xs text-clay">{errors.confirm.message}</p>}
        </div>

        {serverError && <ErrorNote>{serverError}</ErrorNote>}

        <SubmitButton loading={isSubmitting}>{t("register")}</SubmitButton>
      </form>
    </AuthShell>
  );
}
