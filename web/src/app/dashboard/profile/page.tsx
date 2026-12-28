"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, User } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { changePassword, fetchMe, updateMe } from "@/lib/api";

const profileSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters.").max(200),
  preferred_language: z.enum(["en", "am"]),
});

const pwSchema = z.object({
  current_password: z.string().min(1, "Current password is required."),
  new_password: z.string().min(8, "New password must be at least 8 characters."),
});

export default function DashboardProfilePage() {
  const { data: me, refetch } = useQuery({ queryKey: ["me"], queryFn: fetchMe });
  const [profileMsg, setProfileMsg] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: "", preferred_language: "en" },
  });

  const pwForm = useForm<z.infer<typeof pwSchema>>({
    resolver: zodResolver(pwSchema),
  });

  useEffect(() => {
    if (me) {
      profileForm.reset({
        full_name: me.full_name,
        preferred_language: me.preferred_language === "am" ? "am" : "en",
      });
    }
  }, [me, profileForm]);

  async function onSaveProfile(values: z.infer<typeof profileSchema>) {
    setProfileMsg("");
    await updateMe(values);
    await refetch();
    setProfileMsg("Profile updated.");
  }

  async function onChangePw(values: z.infer<typeof pwSchema>) {
    setPwMsg("");
    setPwErr("");
    try {
      const res = await changePassword(values.current_password, values.new_password);
      setPwMsg(res.message);
      pwForm.reset();
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Failed to change password.");
    }
  }

  return (
    <DashboardShell>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-gold" />
            <h1 className="text-lg font-bold text-navy">Account Information</h1>
          </div>
          {me && (
            <p className="text-xs text-navy/60">
              Email: <strong>{me.email}</strong> · Role: <strong className="uppercase">{me.role}</strong>
            </p>
          )}
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-navy/60">Full Name</label>
              <input className="input-base" {...profileForm.register("full_name")} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-navy/60">Preferred Language</label>
              <select className="input-base" {...profileForm.register("preferred_language")}>
                <option value="en">English</option>
                <option value="am">አማርኛ (Amharic)</option>
              </select>
            </div>
            {profileMsg && <p className="text-xs font-semibold text-teal">{profileMsg}</p>}
            <button type="submit" className="btn-primary !py-2 !text-xs">
              Save Profile
            </button>
          </form>
        </div>

        <div className="glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-gold" />
            <h2 className="text-lg font-bold text-navy">Change Password</h2>
          </div>
          <form onSubmit={pwForm.handleSubmit(onChangePw)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-navy/60">Current Password</label>
              <input type="password" className="input-base" {...pwForm.register("current_password")} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-navy/60">New Password</label>
              <input type="password" className="input-base" {...pwForm.register("new_password")} />
              {pwForm.formState.errors.new_password && (
                <p className="mt-1 text-xs text-clay">{pwForm.formState.errors.new_password.message}</p>
              )}
            </div>
            {pwMsg && <p className="text-xs font-semibold text-teal">{pwMsg}</p>}
            {pwErr && <p className="text-xs font-semibold text-clay">{pwErr}</p>}
            <button type="submit" className="btn-secondary !py-2 !text-xs">
              Update Password
            </button>
          </form>
        </div>
      </div>
    </DashboardShell>
  );
}
