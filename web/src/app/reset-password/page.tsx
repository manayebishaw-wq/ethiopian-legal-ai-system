"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { resetPassword } from "@/lib/api";
import { AuthShell, authLinkClass } from "@/components/AuthShell";
import { ErrorNote, FieldLabel, SubmitButton } from "@/components/AuthFormBits";

const schema = z.object({
  token: z.string().min(12, "Enter the reset token from your email or server log."),
  new_password: z.string().min(8, "Password must be at least 8 characters."),
});

function ResetPasswordForm() {
  const sp = useSearchParams();
  const [doneMsg, setDoneMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { token: sp.get("token") || "" },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setDoneMsg("");
    setErrorMsg("");
    try {
      const res = await resetPassword(values.token.trim(), values.new_password);
      setDoneMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Password reset failed");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <FieldLabel htmlFor="rp-token">Reset Token</FieldLabel>
        <input id="rp-token" className="input-base font-mono text-xs" {...register("token")} />
        {errors.token && <p className="mt-1 text-xs text-clay">{errors.token.message}</p>}
      </div>

      <div>
        <FieldLabel htmlFor="rp-pw">New Password</FieldLabel>
        <input id="rp-pw" type="password" className="input-base" {...register("new_password")} />
        {errors.new_password && <p className="mt-1 text-xs text-clay">{errors.new_password.message}</p>}
      </div>

      {doneMsg && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-xs text-green-700 dark:text-green-300">
          {doneMsg}
        </div>
      )}
      {errorMsg && <ErrorNote>{errorMsg}</ErrorNote>}
      <SubmitButton loading={isSubmitting}>Update Password</SubmitButton>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Reset Password"
      subtitle="Set a new password for your account"
      footer={
        <Link href="/login" className={authLinkClass}>
          Sign in with new password
        </Link>
      }
    >
      <Suspense fallback={<div className="h-40 shimmer rounded-2xl" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
