"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { forgotPassword } from "@/lib/api";
import { AuthShell, authLinkClass } from "@/components/AuthShell";
import { ErrorNote, FieldLabel, SubmitButton } from "@/components/AuthFormBits";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
});

export default function ForgotPasswordPage() {
  const [doneMsg, setDoneMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  async function onSubmit(values: z.infer<typeof schema>) {
    setDoneMsg("");
    setErrorMsg("");
    try {
      const res = await forgotPassword(values.email.trim());
      setDoneMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Request failed");
    }
  }

  return (
    <AuthShell
      title="Forgot Password"
      subtitle="Request a password reset token"
      footer={
        <Link href="/login" className={authLinkClass}>
          Back to Sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <FieldLabel htmlFor="fp-email">Email address</FieldLabel>
          <input id="fp-email" type="email" className="input-base" placeholder="you@legal.et" {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-clay">{errors.email.message}</p>}
        </div>

        {doneMsg && (
          <div className="rounded-xl border border-teal/30 bg-teal/10 p-3 text-xs text-teal">
            {doneMsg}{" "}
            <Link href="/reset-password" className="font-bold underline">
              Enter reset token →
            </Link>
          </div>
        )}
        {errorMsg && <ErrorNote>{errorMsg}</ErrorNote>}
        <SubmitButton loading={isSubmitting}>Send Reset Instructions</SubmitButton>
      </form>
    </AuthShell>
  );
}
