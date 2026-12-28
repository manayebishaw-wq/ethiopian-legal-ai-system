"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CheckCircle2, CreditCard, RefreshCw, XCircle } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import {
  cancelSubscription,
  confirmSandboxPayment,
  fetchMySubscription,
  subscribePlan,
} from "@/lib/api";

export default function BillingDashboardPage() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
  });

  async function handleConfirmSandbox(txRef: string) {
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      await confirmSandboxPayment(txRef);
      setMsg(`Payment ${txRef} confirmed and plan activated.`);
      await qc.invalidateQueries();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not confirm payment");
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell>
      {isLoading || !data ? (
        <div className="h-64 shimmer rounded-3xl" />
      ) : (
        <div className="space-y-6">
          {/* Active Plan Header */}
          <div className="glass rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge-gold">Current Plan</span>
                <span className="badge-teal uppercase">{data.payment_mode} mode</span>
                {data.is_admin_bypass && <span className="badge-navy">Admin Full Access</span>}
              </div>
              <h1 className="text-2xl font-bold text-navy">{data.plan.name_en} Plan</h1>
              <p className="text-xs text-navy/65">{data.plan.tagline_en}</p>
              {data.subscription?.current_period_end && (
                <p className="text-xs text-navy/55">
                  Renews / expires: {new Date(data.subscription.current_period_end).toLocaleDateString()} (
                  {data.subscription.billing_cycle} · {data.subscription.currency})
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Link href="/pricing" className="btn-gold !py-2 !px-4 !text-xs">
                <ArrowUpRight className="h-3.5 w-3.5" /> Upgrade / Compare Plans
              </Link>
              {data.plan.code !== "free" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await cancelSubscription();
                        setMsg("Renewal canceled for current billing cycle.");
                        await qc.invalidateQueries({ queryKey: ["my-subscription"] });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="btn-secondary !py-2 !px-3.5 !text-xs"
                  >
                    <XCircle className="h-3.5 w-3.5 text-clay" /> Cancel Auto-Renew
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await subscribePlan({ plan_code: "free" });
                        setMsg("Downgraded to Free plan.");
                        await qc.invalidateQueries();
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="btn-secondary !py-2 !px-3.5 !text-xs"
                  >
                    Downgrade to Free
                  </button>
                </>
              )}
            </div>
          </div>

          {msg && (
            <div className="rounded-2xl border border-teal/35 bg-teal/10 px-4 py-3 text-xs font-semibold text-teal">
              {msg}
            </div>
          )}
          {err && (
            <div className="rounded-2xl border border-clay/35 bg-clay/10 px-4 py-3 text-xs font-semibold text-clay">
              {err}
            </div>
          )}

          {/* Monthly Usage & Quota */}
          <div className="glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy">Monthly Feature Quota ({data.period_key})</h2>
              <button
                type="button"
                onClick={() => void qc.invalidateQueries({ queryKey: ["my-subscription"] })}
                className="btn-secondary !py-1.5 !px-3 !text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.usage.map((u) => {
                const pct = u.unlimited ? 15 : u.limit > 0 ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 0;
                return (
                  <div key={u.feature} className="rounded-2xl border border-navy/10 bg-paper p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-navy capitalize">{u.feature.replace(/_/g, " ")}</span>
                      <span className={u.allowed ? "badge-teal" : "badge-gold"}>
                        {u.allowed ? "Included" : "Upgrade"}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-navy/75">
                      {u.used} / {u.unlimited ? "Unlimited" : u.limit}
                    </p>
                    <div className="h-2 w-full rounded-full bg-navy/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pct >= 90 && !u.unlimited ? "bg-clay" : "bg-teal"}`}
                        style={{ width: `${u.allowed ? Math.max(pct, 6) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment History */}
          <div className="glass rounded-3xl p-6 space-y-3 overflow-x-auto">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-gold" /> Payment History (Telebirr / Chapa)
            </h2>
            {data.recent_payments.length === 0 ? (
              <p className="text-xs text-navy/55">No payment transactions recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-navy/10 text-navy/55 uppercase">
                  <tr>
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">Plan</th>
                    <th className="py-2 pr-4">Provider</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {data.recent_payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-mono text-navy">{p.tx_ref}</td>
                      <td className="py-2.5 pr-4 font-semibold">{p.plan_name} ({p.billing_cycle})</td>
                      <td className="py-2.5 pr-4 uppercase">{p.provider}</td>
                      <td className="py-2.5 pr-4 font-mono">{p.amount} {p.currency}</td>
                      <td className="py-2.5 pr-4">
                        <span className={p.status === "paid" ? "badge-green" : "badge-gold"}>{p.status}</span>
                      </td>
                      <td className="py-2.5">
                        {p.status !== "paid" && data.payment_mode !== "live" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleConfirmSandbox(p.tx_ref)}
                            className="btn-teal !py-1 !px-2.5 !text-[11px]"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Confirm Sandbox
                          </button>
                        ) : (
                          <span className="text-navy/45">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
