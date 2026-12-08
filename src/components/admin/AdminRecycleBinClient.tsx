"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import type { RecycleBinItem } from "@/types/store";

export function AdminRecycleBinClient() {
  const [items, setItems] = useState<RecycleBinItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const syncBin = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/recycle-bin", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setSelectedIds([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncBin();
  }, [syncBin]);

  const allSelected = items.length > 0 && selectedIds.length === items.length;

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function restoreItems(ids: string[]) {
    if (ids.length === 0) return;
    const res = await fetch("/api/admin/recycle-bin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      const data = await res.json();
      const restored: RecycleBinItem[] = data.restored || [];
      // Re-create restored items in their original endpoints where supported
      for (const item of restored) {
        if (item.source === "Products" && item.payload) {
          await fetch("/api/admin/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
          });
        } else if (item.source === "Refunds" && item.payload) {
          await fetch("/api/admin/refunds", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
          });
        } else if (item.source === "Contact" && item.payload) {
          await fetch("/api/admin/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
          });
        }
      }
      setNotice(`Restored ${restored.length} item(s) back to their original section.`);
      syncBin();
    }
  }

  async function permanentDelete(ids: string[]) {
    if (ids.length === 0) return;
    const res = await fetch("/api/admin/recycle-bin", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      setNotice(`Permanently deleted ${ids.length} item(s).`);
      syncBin();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Recycle Bin</h1>
          <p className="text-xs text-slate-500">
            View deleted items with their source head, restore them, or delete permanently.
          </p>
        </div>
        <button
          type="button"
          onClick={syncBin}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Sync</span>
        </button>
      </div>

      {/* Permanent Delete Warning Note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <div>
          <p className="font-semibold">Important Notice (Permanent Deletion):</p>
          <p className="mt-0.5">
            Data deleted permanently from the Recycle Bin can never be recovered, and the company
            is not responsible for permanently deleted data.
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      {/* Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleSelectAll}
            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
          />
          <span>Select All ({selectedIds.length} selected)</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => restoreItems(selectedIds)}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Selected</span>
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => permanentDelete(selectedIds)}
            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Selected</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th className="w-10 px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                />
              </th>
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5">Source Head</th>
              <th className="px-4 py-2.5">Deleted By</th>
              <th className="px-4 py-2.5">Deleted At</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Syncing Recycle Bin...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  <Trash2 className="mx-auto mb-1.5 h-5 w-5 text-slate-300" />
                  Recycle Bin is empty.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleOne(item.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                    />
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{item.title}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {item.source}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{item.deleted_by || "Admin"}</td>
                  <td className="px-4 py-3 text-slate-500">{formatShortDate(item.deleted_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => restoreItems([item.id])}
                        className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => permanentDelete([item.id])}
                        className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
