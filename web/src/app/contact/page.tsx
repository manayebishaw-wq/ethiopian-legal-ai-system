"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Mail, Send } from "lucide-react";
import { submitContactForm } from "@/lib/api";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Enter a valid email address."),
  subject: z.string().min(3, "Subject must be at least 3 characters."),
  message: z.string().min(10, "Message must be at least 10 characters."),
});

type ContactValues = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const [successMsg, setSuccessMsg] = useState("");
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
  });

  async function onSubmit(values: ContactValues) {
    setSuccessMsg("");
    setServerError("");
    try {
      const res = await submitContactForm(values);
      setSuccessMsg(res.message);
      reset();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not send message.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Contact &amp; Inquiries</p>
        <h1 className="text-3xl font-bold text-navy">Get in Touch</h1>
        <p className="text-sm text-navy/65">
          Reach out to submit authentic Federal Negarit Gazeta proclamations, court records, or academic collaboration requests.
        </p>
      </div>

      <div className="glass rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3 border-b border-navy/10 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-solid text-gold">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-navy">Ethiopian Legal Intelligence Administration</p>
            <p className="text-xs text-navy/55">Addis Ababa, Ethiopia · admin@legal.et</p>
          </div>
        </div>

        {successMsg && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-700 dark:text-green-300">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <p>{successMsg}</p>
          </div>
        )}

        {serverError && (
          <div className="rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-navy/60">
                Full Name
              </label>
              <input className="input-base" placeholder="Abebe Bikila" {...register("name")} />
              {errors.name && <p className="mt-1 text-xs text-clay">{errors.name.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-navy/60">
                Email Address
              </label>
              <input type="email" className="input-base" placeholder="you@institution.et" {...register("email")} />
              {errors.email && <p className="mt-1 text-xs text-clay">{errors.email.message}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-navy/60">
              Subject
            </label>
            <input className="input-base" placeholder="Gazette dataset contribution / Legal research inquiry" {...register("subject")} />
            {errors.subject && <p className="mt-1 text-xs text-clay">{errors.subject.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-navy/60">
              Message
            </label>
            <textarea rows={5} className="input-base" placeholder="Describe your inquiry or document set…" {...register("message")} />
            {errors.message && <p className="mt-1 text-xs text-clay">{errors.message.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <Send className="h-4 w-4" />
            {isSubmitting ? "Sending…" : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
}
