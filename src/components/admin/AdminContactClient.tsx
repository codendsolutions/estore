"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, MessageCircle, Phone, RefreshCw, Reply, Send, Trash2, X } from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import type { ContactMessage } from "@/types/store";

function toWhatsAppDigits(rawPhone?: string): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length >= 10 && digits.length <= 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

function buildWhatsAppUrl(rawPhone?: string, text?: string): string {
  const digits = toWhatsAppDigits(rawPhone);
  if (!digits) return "";
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function AdminContactClient(_props: {
  supportEmail?: string;
  supportPhone?: string;
  address?: string;
}) {
  const [items, setItems] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | ContactMessage["status"]>("All");
  const [notice, setNotice] = useState("");
  const [replyTarget, setReplyTarget] = useState<ContactMessage | null>(null);
  const [replyText, setReplyText] = useState("");

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/contact", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  async function updateStatus(id: string, status: ContactMessage["status"]) {
    await fetch("/api/admin/contact", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    loadMessages();
  }

  async function deleteMessage(item: ContactMessage) {
    const res = await fetch(`/api/admin/contact?id=${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetch("/api/admin/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "Contact",
          item_id: item.id,
          title: `${item.name} - ${item.subject}`,
          payload: item,
        }),
      });
      setNotice("Inquiry moved to Recycle Bin.");
      loadMessages();
    }
  }

  async function handleSendReply(channel: "whatsapp" | "email") {
    if (!replyTarget) return;
    const text = replyText.trim();
    if (!text) return;

    if (channel === "whatsapp") {
      const waUrl = buildWhatsAppUrl(replyTarget.phone, text);
      if (waUrl) {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
    } else if (replyTarget.email) {
      const subject = `Re: ${replyTarget.subject || "Your Inquiry"}`;
      window.location.href = `mailto:${encodeURIComponent(replyTarget.email)}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(text)}`;
    }

    await updateStatus(replyTarget.id, "Replied");
    setNotice(`Marked "${replyTarget.name}" as Replied.`);
    setReplyTarget(null);
    setReplyText("");
  }

  const filteredItems = useMemo(() => {
    if (statusFilter === "All") return items;
    return items.filter((item) => item.status === statusFilter);
  }, [items, statusFilter]);

  const statusBadge = (status: ContactMessage["status"]) => {
    if (status === "Resolved") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (status === "Replied") return "bg-blue-50 text-blue-700 border-blue-200";
    return "bg-amber-50 text-amber-700 border-amber-200";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Customer Inquiries</h1>
          <p className="text-xs text-slate-500">
            View storefront inquiries, reply directly via WhatsApp or Email, and manage status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-xs">
            {(["All", "New", "Replied", "Resolved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
                  statusFilter === st
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadMessages}
            title="Refresh Inquiries"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Inquiries ({filteredItems.length})
          </h2>
        </div>

        {filteredItems.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-400">
            {loading ? "Loading inquiries..." : "No inquiries found."}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const waUrl = buildWhatsAppUrl(item.phone);
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 text-xs transition-colors hover:bg-slate-50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{item.name}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatShortDate(item.created_at)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                        {item.email && (
                          <a
                            href={`mailto:${item.email}`}
                            className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline"
                          >
                            <Mail className="h-3 w-3 text-slate-400" />
                            <span>{item.email}</span>
                          </a>
                        )}
                        {item.phone && waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open WhatsApp Chat"
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>{item.phone}</span>
                          </a>
                        )}
                        {item.phone && !waUrl && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span>{item.phone}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTarget(item);
                          setReplyText(`Hi ${item.name}, thank you for contacting us regarding "${item.subject}". `);
                        }}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Reply className="h-3 w-3" />
                        <span>Reply</span>
                      </button>
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateStatus(item.id, e.target.value as ContactMessage["status"])
                        }
                        className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700"
                      >
                        <option value="New">New</option>
                        <option value="Replied">Replied</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteMessage(item)}
                        title="Move to Recycle Bin"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 rounded-md border border-slate-200/80 bg-white p-2.5">
                    <p className="font-semibold text-slate-800">{item.subject || "General Inquiry"}</p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Reply to {replyTarget.name}</h3>
                <p className="text-[11px] text-slate-500">{replyTarget.subject}</p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={4}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write your reply..."
              className="w-full rounded-md border border-slate-300 p-2.5 text-xs outline-none focus:border-blue-500"
            />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              {replyTarget.email && (
                <button
                  type="button"
                  onClick={() => handleSendReply("email")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-blue-600 bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Reply via Email</span>
                </button>
              )}
              {buildWhatsAppUrl(replyTarget.phone) && (
                <button
                  type="button"
                  onClick={() => handleSendReply("whatsapp")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Reply via WhatsApp</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
