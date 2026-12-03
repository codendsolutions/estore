"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Clock, Copy, Globe, RefreshCw, Trash2, X } from "lucide-react";
import { buildDnsInstructions } from "@/lib/vercel-domains";
import type { Tenant, VercelDomainStatusResponse } from "@/types/store";

interface DomainManagerModalProps {
  tenant: Tenant | null;
  onClose: () => void;
  onUpdated: (tenant: Tenant) => void;
}

export function DomainManagerModal({ tenant, onClose, onUpdated }: DomainManagerModalProps) {
  const [domainInput, setDomainInput] = useState("");
  const [status, setStatus] = useState<VercelDomainStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  useEffect(() => {
    if (!tenant) return;
    const activeDomain = tenant.custom_domain || tenant.root_domain || "";
    setDomainInput(activeDomain);
    setError("");
    setStatus(null);
    if (activeDomain) {
      void checkLiveStatus(tenant.id, activeDomain);
    }
  }, [tenant]);

  async function checkLiveStatus(tenantId: string, domain: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/superadmin/domains?tenantId=${encodeURIComponent(tenantId)}&domain=${encodeURIComponent(domain)}`
      );
      const json = (await res.json()) as VercelDomainStatusResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to verify domain.");
      } else {
        setStatus(json);
      }
    } catch {
      setError("Failed to contact domain verification endpoint.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!tenant || !domainInput.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/superadmin/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId: tenant.id, domain: domainInput.trim() }),
      });
      const json = (await res.json()) as {
        tenant?: Tenant;
        status?: VercelDomainStatusResponse;
        error?: string;
      };
      if (!res.ok || !json.tenant) {
        setError(json.error || "Failed to add custom domain.");
        return;
      }
      if (json.status) setStatus(json.status);
      onUpdated(json.tenant);
    } catch {
      setError("Network error while adding domain.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveDomain() {
    if (!tenant) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/superadmin/domains?tenantId=${encodeURIComponent(tenant.id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { tenant?: Tenant; error?: string };
      if (!res.ok || !json.tenant) {
        setError(json.error || "Failed to remove domain.");
        return;
      }
      setDomainInput("");
      setStatus(null);
      onUpdated(json.tenant);
    } catch {
      setError("Network error while removing domain.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy(value: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
      setCopiedValue(value);
      setTimeout(() => setCopiedValue(null), 1800);
    }
  }

  if (!tenant) return null;

  const activeTargetDomain =
    status?.domain || domainInput.trim() || tenant.custom_domain || tenant.root_domain || "";
  const dnsInstructions =
    status?.dnsInstructions ||
    (activeTargetDomain ? buildDnsInstructions(activeTargetDomain) : buildDnsInstructions("www.example.com"));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4.5 w-4.5 text-blue-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Custom Domain &amp; SSL — {tenant.name}
              </h2>
              <p className="text-xs text-slate-500">
                Subdomain: <code>{tenant.subdomain || `${tenant.slug}.platform.local`}</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleAssignDomain} className="mt-4 space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="url"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="www.abc.com or abc.com"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              disabled={loading || !domainInput.trim()}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? "Working..." : "Save & Connect Domain"}
            </button>
            {(tenant.custom_domain || tenant.root_domain) && (
              <button
                type="button"
                onClick={handleRemoveDomain}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                title="Remove custom domain"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Entering <code>www.abc.com</code> or <code>abc.com</code> automatically registers both root and{" "}
            <code>www</code> domains on Vercel with strict tenant isolation.
          </p>
        </form>

        {(tenant.custom_domain || tenant.root_domain) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {tenant.root_domain && (
                <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700">
                  Root: {tenant.root_domain}
                </span>
              )}
              {tenant.custom_domain && (
                <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700">
                  Primary: {tenant.custom_domain}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                checkLiveStatus(tenant.id, tenant.custom_domain || tenant.root_domain || domainInput)
              }
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Verify DNS Status
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {status && (
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                {status.sslStatus === "active" ? (
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="h-4.5 w-4.5 shrink-0 text-amber-600" />
                )}
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    SSL Status:{" "}
                    <span
                      className={
                        status.sslStatus === "active" ? "text-emerald-700" : "text-amber-700"
                      }
                    >
                      {status.sslStatus.toUpperCase()}
                    </span>{" "}
                    · {status.verified ? "DNS Live & Verified" : "Pending DNS Propagation"}
                  </p>
                  <p className="text-[11px] text-slate-600">{status.message}</p>
                </div>
              </div>
            </div>

            {status.variants && status.variants.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {status.variants.map((v) => (
                  <div
                    key={v.domain}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px]"
                  >
                    <span className="font-mono font-medium text-slate-800">{v.domain}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        v.verified && !v.misconfigured
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {v.verified && !v.misconfigured ? "Verified" : "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <div className="flex items-center justify-between bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
            <span>DNS Setup Instructions (Point Customer Domain to Vercel)</span>
            <span className="font-mono text-[10px] font-normal text-slate-500">
              A: 76.76.21.21 · CNAME: cname.vercel-dns.com
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-white text-slate-500">
              <tr>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Name / Host</th>
                <th className="px-3 py-2">Value / Target</th>
                <th className="px-3 py-2 text-right">Copy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {dnsInstructions.map((rec, i) => (
                <tr key={`${rec.type}-${rec.name}-${i}`}>
                  <td className="px-3 py-2 font-mono font-semibold text-slate-900">{rec.type}</td>
                  <td className="px-3 py-2 font-mono text-slate-700">{rec.name}</td>
                  <td className="px-3 py-2">
                    <div className="font-mono text-blue-700">{rec.value}</div>
                    <div className="text-[10px] text-slate-500">{rec.purpose}</div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(rec.value)}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      {copiedValue === rec.value ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
