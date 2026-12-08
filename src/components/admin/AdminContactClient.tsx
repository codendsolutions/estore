"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, Send, Trash2 } from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import type { ContactMessage } from "@/types/store";

export function AdminContactClient({
  supportEmail,
  supportPhone,
  address,
}: {
  supportEmail: string;
  supportPhone: string;
  address: string;
}) {
  const [items, setItems] = useState<ContactMessage[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadMessages = useCallback(async () => {
    const res = await fetch("/api/admin/contact", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      if (res.ok) {
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
        setNotice("Contact inquiry saved.");
        loadMessages();
      }
    } finally {
      setSaving(false);
    }
  }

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
      setNotice("Message moved to Recycle Bin.");
      loadMessages();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Contact & Inquiries</h1>
        <p className="text-xs text-slate-500">
          Log customer contact requests and manage storefront support inquiries.
        </p>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Mail className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Contact Form</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Customer name"
                className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Email *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@email.com"
                className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Order / Product inquiry"
                className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Message *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write inquiry details..."
              className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Submit Contact Form"}</span>
          </button>

          <div className="rounded-md bg-slate-50 p-3 text-[11px] text-slate-500">
            <p className="font-semibold text-slate-700">Storefront Support Info</p>
            <p className="mt-1">Email: {supportEmail || "—"}</p>
            <p>Phone: {supportPhone || "—"}</p>
            <p>Address: {address || "—"}</p>
          </div>
        </form>

        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 lg:col-span-7">
          <h2 className="border-b border-slate-100 pb-2.5 text-sm font-semibold text-slate-900">
            Recent Inquiries ({items.length})
          </h2>
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No inquiries yet.</p>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900">{item.name}</span>{" "}
                      <span className="text-slate-500">({item.email})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">
                        {formatShortDate(item.created_at)}
                      </span>
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateStatus(item.id, e.target.value as ContactMessage["status"])
                        }
                        className="h-6 rounded border border-slate-200 bg-white px-1.5 text-[11px]"
                      >
                        <option value="New">New</option>
                        <option value="Replied">Replied</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteMessage(item)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 font-medium text-slate-700">{item.subject}</p>
                  <p className="mt-1 text-slate-600">{item.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
