"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, FileText, KeyRound, Plus, Trash2, Upload, UserPlus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import {
  addOrganizationMember,
  createOrgApiKey,
  createOrganization,
  fetchMyOrganizations,
  fetchMySubscription,
  fetchOrgApiKeys,
  fetchOrgDocuments,
  removeOrganizationMember,
  revokeOrgApiKey,
  uploadDocument,
} from "@/lib/api";

export default function WorkspaceDashboardPage() {
  const qc = useQueryClient();
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("lawyer");
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState("");
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgType, setNewOrgType] = useState<"law_firm" | "university" | "enterprise">("law_firm");
  const [newOrgDomain, setNewOrgDomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { data: sub } = useQuery({ queryKey: ["my-subscription"], queryFn: fetchMySubscription });
  const { data: orgs = [] } = useQuery({ queryKey: ["my-organizations"], queryFn: fetchMyOrganizations });

  const activeOrg = orgs.find((o) => o.id === selectedOrgId) || orgs[0] || null;
  const activeOrgId = activeOrg?.id || "";

  const canPrivate = Boolean(sub?.is_admin_bypass || sub?.plan.features_json?.private_collections);
  const canApi = Boolean(sub?.is_admin_bypass || sub?.plan.features_json?.api_access);
  const canTeam = Boolean(sub?.is_admin_bypass || sub?.plan.features_json?.shared_workspace);

  const { data: orgDocs = [] } = useQuery({
    queryKey: ["org-docs", activeOrgId],
    queryFn: () => fetchOrgDocuments(activeOrgId),
    enabled: Boolean(activeOrgId),
  });

  const { data: apiKeys = [] } = useQuery({
    queryKey: ["org-keys", activeOrgId],
    queryFn: () => fetchOrgApiKeys(activeOrgId),
    enabled: Boolean(activeOrgId && canApi),
  });

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (!activeOrgId) return;
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      await addOrganizationMember(activeOrgId, { email: inviteEmail.trim(), member_role: inviteRole });
      setInviteEmail("");
      setMsg("Seat added to organization workspace.");
      await qc.invalidateQueries({ queryKey: ["my-organizations"] });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not add member");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateApiKey(e: FormEvent) {
    e.preventDefault();
    if (!activeOrgId) return;
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const created = await createOrgApiKey(activeOrgId, newKeyName.trim());
      setRevealedKey(created.raw_key);
      setNewKeyName("");
      setMsg("API key created. Copy it now — it will not be shown again.");
      await qc.invalidateQueries({ queryKey: ["org-keys", activeOrgId] });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not create API key");
    } finally {
      setBusy(false);
    }
  }

  async function handlePrivateUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const form = new FormData(e.currentTarget);
      form.set("visibility", "organization");
      form.set("publish", "true");
      await uploadDocument(form);
      e.currentTarget.reset();
      setMsg("Private institutional document uploaded and indexed.");
      await qc.invalidateQueries({ queryKey: ["org-docs", activeOrgId] });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Private upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="glass rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold">Institutional &amp; Team Workspaces</p>
            <h1 className="text-2xl font-bold text-navy">Law Firm, University &amp; Enterprise Console</h1>
          </div>
          <Link href="/pricing" className="btn-gold !py-2 !px-4 !text-xs">
            View Institutional Plans
          </Link>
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

        {!canTeam && orgs.length === 0 ? (
          <div className="glass rounded-3xl border border-gold/40 p-8 text-center space-y-4">
            <Building2 className="h-12 w-12 text-gold mx-auto" />
            <h2 className="text-xl font-bold text-navy">Shared Team &amp; Institutional Workspaces Locked</h2>
            <p className="mx-auto max-w-lg text-xs text-navy/70 leading-relaxed">
              Multi-user seats, University domain licensing, private document collections, and Enterprise API keys are
              available on Law Firm, University, and Enterprise plans.
            </p>
            <Link href="/pricing?highlight=law_firm" className="btn-gold !py-2.5 !px-5 !text-xs">
              Upgrade to Institutional Tier →
            </Link>
          </div>
        ) : activeOrg == null ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setErr("");
              try {
                await createOrganization({
                  name: newOrgName.trim(),
                  org_type: newOrgType,
                  license_domain: newOrgDomain.trim() || undefined,
                });
                await qc.invalidateQueries();
                setMsg("Workspace created.");
              } catch (ex) {
                setErr(ex instanceof Error ? ex.message : "Could not create organization");
              } finally {
                setBusy(false);
              }
            }}
            className="glass rounded-3xl p-6 space-y-3 max-w-lg"
          >
            <h2 className="text-base font-bold text-navy">Initialize Your Organization Workspace</h2>
            <input
              required
              placeholder="Organization / Firm / University Name"
              className="input-base !text-xs"
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
            />
            <select
              className="input-base !text-xs"
              value={newOrgType}
              onChange={(e) => setNewOrgType(e.target.value as typeof newOrgType)}
            >
              <option value="law_firm">Law Firm (Multi-Seat Team)</option>
              <option value="university">University (Student &amp; Lecturer License)</option>
              <option value="enterprise">Enterprise (Private Collection &amp; API)</option>
            </select>
            <input
              placeholder="Optional domain (e.g. aau.edu.et)"
              className="input-base !text-xs"
              value={newOrgDomain}
              onChange={(e) => setNewOrgDomain(e.target.value)}
            />
            <button type="submit" disabled={busy} className="btn-primary !text-xs">
              Create Workspace
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Organization Summary & Selector */}
            <div className="glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="badge-navy uppercase">{activeOrg.org_type.replace("_", " ")}</span>
                  <span className="badge-teal">
                    {activeOrg.used_seats} / {activeOrg.seat_limit} Seats Used
                  </span>
                  {activeOrg.license_domain && <span className="badge-gold">@{activeOrg.license_domain}</span>}
                </div>
                <h2 className="mt-1 text-xl font-bold text-navy">{activeOrg.name}</h2>
              </div>
              {orgs.length > 1 && (
                <select
                  className="input-base !w-auto !text-xs"
                  value={activeOrg.id}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                >
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Members / Team Seats */}
            <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
              <form onSubmit={handleInvite} className="glass rounded-3xl p-5 space-y-3 h-fit">
                <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-gold" /> Add Member / Student Seat
                </h3>
                <input
                  type="email"
                  required
                  placeholder={activeOrg.license_domain ? `user@${activeOrg.license_domain}` : "colleague@firm.et"}
                  className="input-base !py-2 !text-xs"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
                <select
                  className="input-base !py-2 !text-xs"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="lawyer">Lawyer / Associate</option>
                  <option value="lecturer">Lecturer / Instructor</option>
                  <option value="student">Law Student</option>
                  <option value="admin">Workspace Admin</option>
                  <option value="member">Member</option>
                </select>
                <button type="submit" disabled={busy} className="btn-primary w-full !py-2 !text-xs">
                  Add Seat
                </button>
              </form>

              <div className="glass rounded-3xl p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-navy">Workspace Members ({activeOrg.members.length})</h3>
                {activeOrg.members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-2xl bg-paper px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-navy">{m.full_name || m.user_email}</p>
                      <p className="text-navy/55">{m.user_email} · {m.member_role}</p>
                    </div>
                    {m.user_id !== activeOrg.owner_user_id && (
                      <button
                        type="button"
                        onClick={async () => {
                          await removeOrganizationMember(activeOrg.id, m.id);
                          await qc.invalidateQueries({ queryKey: ["my-organizations"] });
                        }}
                        className="btn-secondary !py-1 !px-2.5 !text-xs text-clay"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Enterprise Private Collections + API Keys */}
            {canPrivate && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="glass rounded-3xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                    <Upload className="h-4 w-4 text-gold" /> Enterprise Private Document Collection
                  </h3>
                  <form onSubmit={handlePrivateUpload} className="space-y-2.5">
                    <input
                      type="file"
                      name="file"
                      required
                      accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
                      className="input-base !text-xs"
                    />
                    <input name="title" placeholder="Internal Policy / Private Contract Title" className="input-base !py-2 !text-xs" />
                    <button type="submit" disabled={busy} className="btn-teal w-full !py-2 !text-xs">
                      Upload &amp; Index Privately
                    </button>
                  </form>
                  <div className="space-y-1.5 pt-2">
                    {orgDocs.map((d) => (
                      <Link
                        key={d.id}
                        href={`/documents/${d.id}`}
                        className="flex items-center justify-between rounded-xl bg-paper px-3 py-2 text-xs hover:border-gold"
                      >
                        <span className="truncate font-semibold text-navy">{d.title}</span>
                        <FileText className="h-3.5 w-3.5 text-teal shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>

                {canApi && (
                  <div className="glass rounded-3xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-gold" /> Enterprise REST API Keys
                    </h3>
                    <form onSubmit={handleCreateApiKey} className="flex gap-2">
                      <input
                        required
                        placeholder="Key label (e.g. Case Sync Service)"
                        className="input-base !py-2 !text-xs"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                      />
                      <button type="submit" disabled={busy} className="btn-primary !py-2 !px-3.5 !text-xs shrink-0">
                        <Plus className="h-3.5 w-3.5" /> Create
                      </button>
                    </form>
                    {revealedKey && (
                      <div className="rounded-xl border border-teal/40 bg-teal/10 p-3 text-xs font-mono break-all text-navy">
                        Copy new `X-API-Key`: <strong>{revealedKey}</strong>
                      </div>
                    )}
                    <div className="space-y-2">
                      {apiKeys.map((k) => (
                        <div key={k.id} className="flex items-center justify-between rounded-xl bg-paper px-3 py-2 text-xs">
                          <div>
                            <p className="font-bold text-navy">{k.name}</p>
                            <p className="font-mono text-navy/55">{k.key_prefix}••••••••</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await revokeOrgApiKey(activeOrg.id, k.id);
                              await qc.invalidateQueries({ queryKey: ["org-keys", activeOrgId] });
                            }}
                            className="btn-secondary !py-1 !px-2 !text-[11px] text-clay"
                          >
                            Revoke
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
