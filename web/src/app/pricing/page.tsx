"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Landmark,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  cancelSubscription,
  confirmSandboxPayment,
  fetchMySubscription,
  fetchPlans,
  startCheckout,
  subscribePlan,
} from "@/lib/api";
import type { CheckoutResponse, Plan } from "@/lib/types";
import { useAuth, useI18n } from "@/components/Providers";

const COMPARISON_ROWS: { key: string; label: string; labelAm: string }[] = [
  { key: "basic_search", label: "Basic keyword & FTS legal search", labelAm: "መሠረታዊ የሕግ ቃላት ፍለጋ" },
  { key: "advanced_search", label: "Advanced semantic & cross-lingual AI search", labelAm: "የላቀ AI እና የሁለት ቋንቋ ፍለጋ" },
  { key: "voice_search", label: "Whisper voice search & audio TTS", labelAm: "በድምፅ ፍለጋ እና ንባብ" },
  { key: "document_analysis", label: "AI legal document & status analysis", labelAm: "የሰነድ AI ትንተና" },
  { key: "case_comparison", label: "Precedent & Cassation case similarity comparison", labelAm: "የተመሳሳይ ጉዳዮች ንጽጽር" },
  { key: "shared_workspace", label: "Multi-seat shared team workspace", labelAm: "የጋራ የቡድን መሥሪያ ቦታ" },
  { key: "institutional_licensing", label: "Institutional licensing (domain / campus seats)", labelAm: "ተቋማዊ ፈቃድ" },
  { key: "private_collections", label: "Private institutional document collections", labelAm: "የግል ሰነድ ክምችት" },
  { key: "custom_ai_search", label: "Custom AI search over private documents", labelAm: "ብጁ የAI ፍለጋ" },
  { key: "api_access", label: "Programmatic REST API keys", labelAm: "የREST API መዳረሻ" },
];

function formatLimit(n: number): string {
  if (n < 0) return "Unlimited";
  if (n === 0) return "—";
  return `${n.toLocaleString()}/mo`;
}

function PricingContent() {
  const { lang } = useI18n();
  const auth = useAuth();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const highlightedCode = searchParams.get("highlight") || "premium";

  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [currency, setCurrency] = useState<"ETB" | "USD">("ETB");
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);
  const [provider, setProvider] = useState<"telebirr" | "chapa" | "manual_bank">("telebirr");
  const [phone, setPhone] = useState("");
  const [orgName, setOrgName] = useState("");
  const [licenseDomain, setLicenseDomain] = useState("");
  const [checkoutResp, setCheckoutResp] = useState<CheckoutResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["billing-plans"],
    queryFn: fetchPlans,
  });

  const { data: subStatus } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
    enabled: Boolean(auth.email),
  });

  const activeCode = subStatus?.plan.code || "free";
  const activeRank = subStatus?.plan.tier_rank ?? 0;

  function planPrice(plan: Plan): string {
    const val =
      currency === "USD"
        ? cycle === "yearly"
          ? plan.price_usd_yearly
          : plan.price_usd_monthly
        : cycle === "yearly"
          ? plan.price_etb_yearly
          : plan.price_etb_monthly;
    if (val === 0) return lang === "am" ? "ነፃ" : "Free";
    return currency === "ETB" ? `${val.toLocaleString()} ETB` : `$${val.toLocaleString()}`;
  }

  async function handleSelectPlan(plan: Plan) {
    setMsg("");
    setErr("");
    setCheckoutResp(null);
    if (!auth.email) {
      setErr("Sign in or create an account first to manage or upgrade your Mizan subscription.");
      return;
    }

    if (plan.code === "free" || plan.tier_rank < activeRank) {
      setBusy(true);
      try {
        await subscribePlan({
          plan_code: plan.code,
          billing_cycle: cycle,
          currency,
        });
        await qc.invalidateQueries({ queryKey: ["my-subscription"] });
        setMsg(`Switched your active plan to ${plan.name_en}.`);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Plan change failed");
      } finally {
        setBusy(false);
      }
      return;
    }

    setCheckoutPlan(plan);
  }

  async function handleInitiateCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutPlan) return;
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const resp = await startCheckout({
        plan_code: checkoutPlan.code,
        provider,
        billing_cycle: cycle,
        currency,
        phone_number: provider === "telebirr" ? phone.trim() : undefined,
        organization_name: ["law_firm", "university", "enterprise"].includes(checkoutPlan.code)
          ? orgName.trim() || undefined
          : undefined,
        license_domain: checkoutPlan.code === "university" ? licenseDomain.trim() || undefined : undefined,
      });
      setCheckoutResp(resp);
      setMsg(resp.message);
      await qc.invalidateQueries({ queryKey: ["my-subscription"] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Checkout failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmSandbox() {
    if (!checkoutResp) return;
    setBusy(true);
    setErr("");
    try {
      const updated = await confirmSandboxPayment(checkoutResp.payment.tx_ref);
      setMsg(`Payment confirmed! Active plan: ${updated.plan.name_en}.`);
      setCheckoutPlan(null);
      setCheckoutResp(null);
      await qc.invalidateQueries();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Confirmation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Header & Toggles */}
      <section className="glass rounded-4xl p-6 sm:p-10 text-center space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1 text-xs font-bold uppercase tracking-[0.16em] text-gold">
          <Scale className="h-3.5 w-3.5" /> Freemium · SaaS · Institutional Licensing
        </div>

        <h1 className="text-3xl font-bold text-navy sm:text-4xl">
          {lang === "am"
            ? "የሚዛን የሕግ AI ዕቅዶች እና ተቋማዊ ፈቃዶች"
            : "Mizan Ethiopian Legal AI — Plans & Institutional Licensing"}
        </h1>
        <p className="mx-auto max-w-2xl text-sm text-navy/70">
          Start free with essential keyword search and introductory AI questions, or unlock advanced semantic search,
          Amharic voice search, Cassation case comparison, law firm teams, university licenses, and private enterprise
          collections powered by Telebirr and Chapa.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <div className="inline-flex rounded-xl border border-navy/15 bg-surface p-1">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                cycle === "monthly" ? "bg-navy-solid text-white" : "text-navy/70"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                cycle === "yearly" ? "bg-navy-solid text-white" : "text-navy/70"
              }`}
            >
              Yearly (Save 2 mos)
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-navy/15 bg-surface p-1">
            {(["ETB", "USD"] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  currency === cur ? "bg-gold text-white" : "text-navy/70"
                }`}
              >
                {cur}
              </button>
            ))}
          </div>
        </div>

        {subStatus && (
          <div className="mx-auto max-w-xl rounded-2xl border border-teal/30 bg-teal/10 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-navy">
              Active Plan: <strong className="text-teal">{subStatus.plan.name_en}</strong> (
              {subStatus.subscription?.billing_cycle || "monthly"})
            </span>
            <div className="flex items-center gap-2">
              <Link href="/dashboard/billing" className="font-bold text-teal hover:underline">
                View Usage &amp; Receipts →
              </Link>
              {activeCode !== "free" && !subStatus.subscription?.cancel_at_period_end && (
                <button
                  type="button"
                  onClick={async () => {
                    await cancelSubscription();
                    await qc.invalidateQueries({ queryKey: ["my-subscription"] });
                    setMsg("Auto-renewal canceled; active access remains until period end.");
                  }}
                  className="text-clay hover:underline font-semibold"
                >
                  Cancel renewal
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {msg && (
        <div className="rounded-2xl border border-teal/35 bg-teal/10 px-4 py-3 text-xs font-semibold text-teal">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-clay/35 bg-clay/10 px-4 py-3 text-xs font-semibold text-clay flex flex-wrap items-center justify-between gap-2">
          <span>{err}</span>
          {!auth.email && (
            <Link href="/login" className="btn-primary !py-1.5 !px-3 !text-xs">
              Sign in / Register
            </Link>
          )}
        </div>
      )}

      {/* Plan Cards Grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-80 shimmer rounded-3xl" />
          ))}
        </div>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = auth.email && activeCode === plan.code;
            const isFocus = plan.code === highlightedCode || plan.is_popular;
            const isUpgrade = plan.tier_rank > activeRank;
            return (
              <div
                key={plan.id}
                className={`glass card-hover rounded-3xl p-6 flex flex-col justify-between space-y-5 ${
                  isCurrent
                    ? "border-2 border-teal ring-2 ring-teal/20"
                    : isFocus
                      ? "border-2 border-gold/60"
                      : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="badge-navy uppercase">{plan.billing_type.replace("_", " ")}</span>
                    {isCurrent ? (
                      <span className="badge-green">
                        <CheckCircle2 className="h-3 w-3" /> Current Plan
                      </span>
                    ) : plan.is_popular ? (
                      <span className="badge-gold">
                        <Sparkles className="h-3 w-3" /> Most Popular
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-navy">
                      {lang === "am" ? `${plan.name_am} (${plan.name_en})` : plan.name_en}
                    </h2>
                    <p className="mt-1 text-xs text-navy/65 leading-relaxed">
                      {lang === "am" ? plan.tagline_am : plan.tagline_en}
                    </p>
                  </div>

                  <div className="pt-1">
                    <span className="text-3xl font-bold text-navy">{planPrice(plan)}</span>
                    {plan.price_etb_monthly > 0 && (
                      <span className="text-xs text-navy/50"> / {cycle === "yearly" ? "year" : "month"}</span>
                    )}
                  </div>

                  <div className="rounded-2xl bg-paper p-3 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-navy/60">AI Questions</span>
                      <span className="font-bold text-navy">{formatLimit(plan.ai_questions_limit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-navy/60">Legal Searches</span>
                      <span className="font-bold text-navy">{formatLimit(plan.search_limit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-navy/60">Voice Search</span>
                      <span className="font-bold text-navy">{formatLimit(plan.voice_search_limit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-navy/60">Team / License Seats</span>
                      <span className="font-bold text-navy">{plan.max_seats} seat(s)</span>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs">
                    {COMPARISON_ROWS.filter((r) => plan.features_json?.[r.key]).map((r) => (
                      <li key={r.key} className="flex items-start gap-2 text-navy/80">
                        <Check className="h-3.5 w-3.5 text-teal shrink-0 mt-0.5" />
                        <span>{lang === "am" ? r.labelAm : r.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={Boolean(isCurrent) || busy}
                  onClick={() => void handleSelectPlan(plan)}
                  className={`w-full !py-2.5 !text-xs ${
                    isCurrent
                      ? "btn-secondary opacity-60 cursor-default"
                      : isUpgrade
                        ? "btn-gold"
                        : "btn-primary"
                  }`}
                >
                  {isCurrent
                    ? "Active Plan"
                    : !auth.email
                      ? "Sign in to Select"
                      : isUpgrade
                        ? `Upgrade to ${plan.name_en}`
                        : `Switch / Downgrade to ${plan.name_en}`}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Checkout Drawer / Modal */}
      {checkoutPlan && (
        <section className="glass rounded-3xl border-2 border-gold/50 p-6 sm:p-8 space-y-5 animate-fade-up">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold">Ethiopian Payment Checkout</p>
              <h2 className="text-2xl font-bold text-navy">
                Complete Upgrade to {checkoutPlan.name_en} ({planPrice(checkoutPlan)} / {cycle})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setCheckoutPlan(null);
                setCheckoutResp(null);
              }}
              className="btn-secondary !p-2"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleInitiateCheckout} className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wide text-navy/60">1. Choose Payment Provider</p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  { id: "telebirr", label: "Telebirr", sub: "Ethio Telecom Mobile", icon: Smartphone },
                  { id: "chapa", label: "Chapa", sub: "CBE / Cards / Wallets", icon: CreditCard },
                  { id: "manual_bank", label: "Bank / PO", sub: "Institutional Invoice", icon: Landmark },
                ].map(({ id, label, sub, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setProvider(id as typeof provider)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      provider === id
                        ? "border-gold bg-gold/10 ring-1 ring-gold/40"
                        : "border-navy/15 bg-surface hover:border-navy/35"
                    }`}
                  >
                    <Icon className="h-5 w-5 text-gold mb-1.5" />
                    <p className="text-sm font-bold text-navy">{label}</p>
                    <p className="text-[11px] text-navy/55">{sub}</p>
                  </button>
                ))}
              </div>

              {provider === "telebirr" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-navy">
                    Telebirr Phone Number (Ethiopia)
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+251911223344 or 0911223344"
                    className="input-base"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              )}

              {["law_firm", "university", "enterprise"].includes(checkoutPlan.code) && (
                <div className="space-y-3 rounded-2xl border border-navy/10 bg-paper p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-teal flex items-center gap-1.5">
                    {checkoutPlan.code === "university" ? (
                      <GraduationCap className="h-4 w-4" />
                    ) : (
                      <Building2 className="h-4 w-4" />
                    )}
                    Institutional Organization Setup
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="Organization / Law Firm / University Name"
                    className="input-base !py-2 !text-xs"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                  />
                  {checkoutPlan.code === "university" && (
                    <input
                      type="text"
                      placeholder="University Email Domain (e.g. aau.edu.et)"
                      className="input-base !py-2 !text-xs"
                      value={licenseDomain}
                      onChange={(e) => setLicenseDomain(e.target.value)}
                    />
                  )}
                </div>
              )}

              <button type="submit" disabled={busy} className="btn-primary w-full">
                <ShieldCheck className="h-4 w-4" />
                {busy ? "Initializing Secure Payment…" : `Pay ${planPrice(checkoutPlan)} via ${provider.toUpperCase()}`}
              </button>
            </div>

            <div className="rounded-2xl border border-navy/10 bg-paper p-5 space-y-4">
              <h3 className="text-sm font-bold text-navy">Transaction &amp; Verification Status</h3>
              {checkoutResp ? (
                <div className="space-y-3 text-xs">
                  <p className="font-mono text-navy">
                    Reference: <strong>{checkoutResp.payment.tx_ref}</strong>
                  </p>
                  <p className="text-navy/75">{checkoutResp.message}</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {checkoutResp.sandbox && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConfirmSandbox()}
                        className="btn-teal !py-2 !px-4 !text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Sandbox Payment &amp; Activate
                      </button>
                    )}
                    {!checkoutResp.sandbox && checkoutResp.payment.checkout_url && (
                      <a
                        href={checkoutResp.payment.checkout_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-gold !py-2 !px-4 !text-xs"
                      >
                        Open Hosted Gateway Checkout →
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-navy/65">
                  All prices are verified server-side in PostgreSQL. Telebirr and Chapa callbacks are validated by
                  cryptographic signature before activating your subscription or institutional workspace.
                </p>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Full Feature Comparison Matrix */}
      <section className="glass rounded-3xl p-6 overflow-x-auto space-y-4">
        <h2 className="text-xl font-bold text-navy">Plan Feature Comparison</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-navy/15 text-navy/60 uppercase">
            <tr>
              <th className="py-3 pr-4">Capability</th>
              {plans.map((p) => (
                <th key={p.id} className="py-3 px-3 text-center font-bold text-navy">
                  {p.name_en}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            <tr>
              <td className="py-3 pr-4 font-semibold text-navy">Monthly AI Questions</td>
              {plans.map((p) => (
                <td key={p.id} className="py-3 px-3 text-center font-mono">
                  {formatLimit(p.ai_questions_limit)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 font-semibold text-navy">Monthly Search Quota</td>
              {plans.map((p) => (
                <td key={p.id} className="py-3 px-3 text-center font-mono">
                  {formatLimit(p.search_limit)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 font-semibold text-navy">Included User Seats</td>
              {plans.map((p) => (
                <td key={p.id} className="py-3 px-3 text-center font-mono">
                  {p.max_seats}
                </td>
              ))}
            </tr>
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.key}>
                <td className="py-3 pr-4 font-medium text-navy/85">
                  {lang === "am" ? row.labelAm : row.label}
                </td>
                {plans.map((p) => (
                  <td key={p.id} className="py-3 px-3 text-center">
                    {p.features_json?.[row.key] ? (
                      <CheckCircle2 className="h-4 w-4 text-teal mx-auto" />
                    ) : (
                      <span className="text-navy/25">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="h-96 shimmer rounded-3xl" />}>
      <PricingContent />
    </Suspense>
  );
}
