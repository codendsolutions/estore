"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Globe,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
} from "lucide-react";
import { CreateBrandModal } from "@/components/superadmin/CreateBrandModal";
import { DomainManagerModal } from "@/components/superadmin/DomainManagerModal";
import { getTenantLockState } from "@/lib/tenant-lock";
import { formatShortDate } from "@/lib/utils";
import type { PaginatedResult, SubscriptionPlan, Tenant } from "@/types/store";

interface TenantsTableClientProps {
  initialData: PaginatedResult<Tenant>;
  basePath: string;
  initialQuery: {
    q: string;
    status: string;
    plan: string;
  };
  paginationFooter?: React.ReactNode;
}

export function TenantsTableClient({
  initialData,
  basePath,
  initialQuery,
  paginationFooter,
}: TenantsTableClientProps) {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>(initialData.items);
  const [q, setQ] = useState(initialQuery.q);
  const [status, setStatus] = useState(initialQuery.status);
  const [plan, setPlan] = useState(initialQuery.plan);

  const [createOpen, setCreateOpen] = useState(false);
  const [domainTenant, setDomainTenant] = useState<Tenant | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string>("");

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(initialData.limit));
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);
    if (plan !== "all") params.set("plan", plan);
    router.push(`${basePath}?${params.toString()}`);
  }

  async function handleRenew(tenant: Tenant, extendDays = 30) {
    setBusyId(tenant.id);
    setToast("");
    try {
      const res = await fetch(`/api/superadmin/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extendDays, subscription_status: "active" }),
      });
      const json = (await res.json()) as { tenant?: Tenant; error?: string };
      if (!res.ok || !json.tenant) {
        setToast(json.error || "Failed to renew subscription.");
        return;
      }
      setTenants((prev) => prev.map((t) => (t.id === tenant.id ? json.tenant! : t)));
      setToast(`Extended ${tenant.name} by ${extendDays} days.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSuspend(tenant: Tenant) {
    setBusyId(tenant.id);
    setToast("");
    try {
      const nextSuspended = !tenant.is_suspended;
      const res = await fetch(`/api/superadmin/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_suspended: nextSuspended }),
      });
      const json = (await res.json()) as { tenant?: Tenant; error?: string };
      if (!res.ok || !json.tenant) {
        setToast(json.error || "Failed to update store state.");
        return;
      }
      setTenants((prev) => prev.map((t) => (t.id === tenant.id ? json.tenant! : t)));
      setToast(`${tenant.name} ${nextSuspended ? "suspended" : "activated"}.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleChangePlan(tenant: Tenant, nextPlan: SubscriptionPlan) {
    const fee = nextPlan === "Pro" ? 199 : nextPlan === "Growth" ? 79 : 29;
    setBusyId(tenant.id);
    try {
      const res = await fetch(`/api/superadmin/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription_plan: nextPlan, monthly_fee: fee }),
      });
      const json = (await res.json()) as { tenant?: Tenant };
      if (res.ok && json.tenant) {
        setTenants((prev) => prev.map((t) => (t.id === tenant.id ? json.tenant! : t)));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={applyFilters} className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              inputMode="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search brand, domain, email..."
              className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-slate-900"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-slate-900"
          >
            <option value="all">All Plans</option>
            <option value="Starter">Starter</option>
            <option value="Growth">Growth</option>
            <option value="Pro">Pro</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200"
          >
            Filter
          </button>
        </form>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New Brand Store
        </button>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-800">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast("")}
            className="font-semibold text-blue-900"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Brand / Owner</th>
                <th className="px-4 py-3">Domains &amp; SSL</th>
                <th className="px-4 py-3">Plan &amp; MRR</th>
                <th className="px-4 py-3">Status &amp; Expiry</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No tenants match the current filters.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => {
                  const lock = getTenantLockState(t);
                  const isBusy = busyId === t.id;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        <div className="text-[11px] text-slate-500">
                          <code>/{t.slug}</code> · {t.support_email}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-[11px] text-slate-600">
                          Sub: <code>{t.subdomain || `${t.slug}.platform.local`}</code>
                        </div>
                        {t.custom_domain || t.root_domain ? (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-medium text-slate-900">
                              {t.custom_domain || t.root_domain}
                            </span>
                            {t.root_domain &&
                              t.custom_domain &&
                              t.root_domain !== t.custom_domain && (
                                <span className="text-[10px] text-slate-500">
                                  ({t.root_domain})
                                </span>
                              )}
                            {t.domain_verified || t.custom_domain_verified ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                SSL Active
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                                DNS Pending
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">No custom domain</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={t.subscription_plan}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleChangePlan(t, e.target.value as SubscriptionPlan)
                            }
                            className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-medium text-slate-800"
                          >
                            <option value="Starter">Starter</option>
                            <option value="Growth">Growth</option>
                            <option value="Pro">Pro</option>
                          </select>
                          <span className="font-semibold text-slate-900">${t.monthly_fee}/mo</span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          {t.is_suspended ? (
                            <span className="inline-flex w-fit rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                              Suspended
                            </span>
                          ) : lock.reason === "expired" ? (
                            <span className="inline-flex w-fit rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              Expired (Locked)
                            </span>
                          ) : (
                            <span className="inline-flex w-fit rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Active
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500">
                            Exp: {formatShortDate(t.subscription_expires_at)}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDomainTenant(t)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Globe className="h-3 w-3" />
                            Domain &amp; DNS
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRenew(t, 30)}
                            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                          >
                            <CalendarPlus className="h-3 w-3" />
                            +30d
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleSuspend(t)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
                              t.is_suspended
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                            }`}
                          >
                            {t.is_suspended ? (
                              <>
                                <PlayCircle className="h-3 w-3" />
                                Activate
                              </>
                            ) : (
                              <>
                                <PauseCircle className="h-3 w-3" />
                                Suspend
                              </>
                            )}
                          </button>
                          <Link
                            href={`/store/${t.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Store
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {paginationFooter}
      </div>

      <CreateBrandModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(tenant) => {
          setTenants((prev) => [tenant, ...prev]);
          setToast(`Created brand "${tenant.name}".`);
          router.refresh();
        }}
      />

      <DomainManagerModal
        tenant={domainTenant}
        onClose={() => setDomainTenant(null)}
        onUpdated={(updated) => {
          setTenants((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
          setDomainTenant(updated);
          router.refresh();
        }}
      />
    </div>
  );
}
