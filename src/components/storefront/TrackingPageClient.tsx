"use client";

import { useCallback, useEffect, useState } from "react";
import { PackageCheck, Search, Truck } from "lucide-react";

interface TrackResult {
  order_number: string;
  status: string;
  tracking_number?: string | null;
  courier_company?: string | null;
  customer_name?: string;
  city?: string;
  created_at?: string;
  updated_at?: string;
}

export function TrackingPageClient({
  tenantId,
  primaryColor,
}: {
  tenantId: string;
  primaryColor: string;
}) {
  const [trackingCode, setTrackingCode] = useState("");
  const [activeCode, setActiveCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);

  const fetchTracking = useCallback(
    async (code: string, silent = false) => {
      if (!code.trim()) return;
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const res = await fetch(
          `/api/store/${tenantId}/track?trackingNumber=${encodeURIComponent(code.trim())}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        const found = data.tracking || data.order;
        if (!res.ok || !found) {
          if (!silent) {
            setResult(null);
            setError(data.error || "Tracking details not found. Please check your tracking number.");
          }
        } else {
          setResult(found);
          if (!silent) setError("");
        }
      } catch {
        if (!silent) setError("Unable to fetch tracking details right now.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [tenantId]
  );

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const code = trackingCode.trim();
    if (!code) return;
    setActiveCode(code);
    await fetchTracking(code, false);
  }

  useEffect(() => {
    if (!activeCode || !result) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchTracking(activeCode, true);
      }
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [activeCode, result, fetchTracking]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#e6decb] bg-white p-4 shadow-xs sm:p-8">
        <div className="text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: "#f2ece0", color: primaryColor }}
          >
            <Truck className="h-6 w-6" />
          </div>
          <h1
            className="mt-3 text-2xl font-bold tracking-tight"
            style={{ color: primaryColor }}
          >
            Track Your Order
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Enter your tracking number below for realtime dispatch and delivery status.
          </p>
        </div>

        <form onSubmit={handleTrack} className="mt-5 flex flex-col gap-2 sm:mt-6 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="e.g. TRK-123456"
              className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs focus:border-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex h-10 items-center justify-center rounded-lg px-5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Checking..." : "Track"}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-6 space-y-3 rounded-xl border border-[#e6decb] bg-[#faf7f2] p-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#e6decb] pb-2.5">
              <div>
                <span className="font-bold text-slate-900">
                  {result.tracking_number || result.order_number}
                </span>
                {result.tracking_number && (
                  <p className="text-[10px] text-slate-500">Order: {result.order_number}</p>
                )}
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                <PackageCheck className="h-3 w-3" />
                {result.status}
              </span>
            </div>
            {result.customer_name && (
              <p className="text-slate-600">
                <strong className="text-slate-800">Customer:</strong> {result.customer_name}
              </p>
            )}
            {result.city && (
              <p className="text-slate-600">
                <strong className="text-slate-800">Destination:</strong> {result.city}
              </p>
            )}
            {result.courier_company && (
              <p className="text-slate-600">
                <strong className="text-slate-800">Courier:</strong> {result.courier_company}
              </p>
            )}
            <p className="text-[10px] text-emerald-700">
              ● Live status auto-syncing every 10s
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
