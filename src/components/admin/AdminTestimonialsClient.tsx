"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  MessageSquareQuote,
  Pencil,
  Plus,
  Star,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { formatShortDate } from "@/lib/utils";
import type { Customer, Testimonial } from "@/types/store";

export function AdminTestimonialsClient({
  initialTestimonials,
  customers,
  productTitles,
  locked,
}: {
  initialTestimonials: Testimonial[];
  customers: Customer[];
  productTitles: string[];
  locked: boolean;
}) {
  const [items, setItems] = useState<Testimonial[]>(initialTestimonials);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerLocation, setCustomerLocation] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const publishedCount = items.filter((t) => t.is_published).length;
  const draftCount = items.length - publishedCount;
  const avgRating =
    items.length > 0
      ? (items.reduce((sum, t) => sum + Number(t.rating || 5), 0) / items.length).toFixed(1)
      : "5.0";

  function handleSelectCustomer(customerId: string) {
    setSelectedCustomerId(customerId);
    if (!customerId) return;
    const match = customers.find((c) => c.id === customerId);
    if (match) {
      setCustomerName(match.full_name || match.email);
      setCustomerLocation(match.city || "Verified Customer");
    }
  }

  function resetForm() {
    setEditingId(null);
    setSelectedCustomerId("");
    setCustomerName("");
    setCustomerLocation("");
    setProductTitle("");
    setRating(5);
    setQuote("");
    setIsPublished(true);
  }

  function startEdit(t: Testimonial) {
    setEditingId(t.id);
    setSelectedCustomerId(t.customer_id || "");
    setCustomerName(t.customer_name);
    setCustomerLocation(t.customer_location || "");
    setProductTitle(t.product_title || "");
    setRating(t.rating || 5);
    setQuote(t.quote);
    setIsPublished(t.is_published);
    setError("");
    setNotice("");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        customer_id: selectedCustomerId || null,
        customer_name: customerName,
        customer_location: customerLocation,
        product_title: productTitle,
        rating,
        quote,
        is_published: isPublished,
      };
      const res = await fetch("/api/admin/testimonials", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        testimonials?: Testimonial[];
        error?: string;
      };
      if (!res.ok || !json.testimonials) {
        setError(json.error || "Failed to save testimonial.");
        return;
      }
      setItems(json.testimonials);
      setNotice(
        editingId
          ? "Testimonial updated and synced live to storefront."
          : "Testimonial added and synced live to Home page."
      );
      resetForm();
    } catch {
      setError("Network error while saving testimonial.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish(t: Testimonial) {
    if (locked) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/testimonials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: t.id, is_published: !t.is_published }),
      });
      const json = (await res.json()) as { testimonials?: Testimonial[]; error?: string };
      if (!res.ok || !json.testimonials) {
        setError(json.error || "Failed to update visibility.");
        return;
      }
      setItems(json.testimonials);
      setNotice(
        !t.is_published
          ? "Testimonial published live on Home page."
          : "Testimonial hidden from storefront."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (locked) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { testimonials?: Testimonial[]; error?: string };
      if (!res.ok || !json.testimonials) {
        setError(json.error || "Failed to delete testimonial.");
        return;
      }
      setItems(json.testimonials);
      if (editingId === id) resetForm();
      setNotice("Testimonial deleted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Testimonials
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{items.length}</p>
        </div>
        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Live on Home Page
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{publishedCount}</p>
        </div>
        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Hidden / Draft
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-700 tabular-nums">{draftCount}</p>
        </div>
        <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Average Rating
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-bold text-amber-600 tabular-nums">
            <span>{avgRating}</span>
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Admin Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-3.5 rounded-lg border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MessageSquareQuote className="h-4 w-4 text-blue-600" />
              {editingId ? "Edit Customer Testimonial" : "Add Testimonial (Admin Only)"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3 w-3" />
                Cancel
              </button>
            )}
          </div>

          <p className="rounded-md bg-blue-50/70 px-3 py-2 text-[11px] text-blue-800">
            Customers cannot submit reviews from the storefront. Only testimonials created and
            published here appear live on your Home page.
          </p>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Link Existing Customer (Optional)
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleSelectCustomer(e.target.value)}
              disabled={locked || busy}
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">-- Enter manually or pick registered customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.email}) {c.city ? `- ${c.city}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
                disabled={locked || busy}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                City / Label
              </label>
              <input
                type="text"
                value={customerLocation}
                onChange={(e) => setCustomerLocation(e.target.value)}
                placeholder="e.g. Lahore • Verified Buyer"
                disabled={locked || busy}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Reviewed Product (Optional)
            </label>
            <input
              type="text"
              list="store-product-titles"
              value={productTitle}
              onChange={(e) => setProductTitle(e.target.value)}
              placeholder="Pick or type product name"
              disabled={locked || busy}
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-blue-500"
            />
            <datalist id="store-product-titles">
              {productTitles.map((title) => (
                <option key={title} value={title} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Rating
            </label>
            <div className="mt-1 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  disabled={locked || busy}
                  className="cursor-pointer rounded p-1 transition hover:bg-amber-50"
                  title={`${star} Stars`}
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating ? "fill-amber-400 text-amber-500" : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-1 text-xs font-medium text-slate-600">{rating}/5</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Customer Review Quote *
            </label>
            <textarea
              rows={4}
              required
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Write verified customer feedback to display below Our Ingredient Promise..."
              disabled={locked || busy}
              className="mt-1 w-full rounded-md border border-slate-200 bg-white p-2.5 text-xs leading-relaxed text-slate-900 outline-none focus:border-blue-500"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              disabled={locked || busy}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <span>Publish immediately on Website Home page</span>
          </label>

          <button
            type="submit"
            disabled={locked || busy}
            className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {busy
              ? "Saving..."
              : editingId
                ? "Update Testimonial"
                : "Add & Publish Testimonial"}
          </button>
        </form>

        {/* Testimonials List */}
        <div className="space-y-3 rounded-lg border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Curated Customer Testimonials ({items.length})
            </h2>
            <span className="text-[11px] text-slate-500">
              Shown directly below Our Ingredient Promise
            </span>
          </div>

          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
              <MessageSquareQuote className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">No testimonials added yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Create your first customer testimonial using the form on the left. Once published, it
                appears live on your Home page.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 transition hover:bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        {t.customer_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-900">
                            {t.customer_name}
                          </span>
                          {t.customer_id && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <UserCheck className="h-2.5 w-2.5" />
                              Linked Customer
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              t.is_published
                                ? "bg-blue-50 text-blue-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {t.is_published ? "Live on Home" : "Hidden"}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          {t.customer_location && (
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="h-3 w-3" />
                              {t.customer_location}
                            </span>
                          )}
                          {t.product_title && (
                            <span className="rounded bg-white px-1.5 py-0.5 font-medium text-slate-600 ring-1 ring-slate-200">
                              {t.product_title}
                            </span>
                          )}
                          <span>{formatShortDate(t.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={locked || busy}
                        onClick={() => void handleTogglePublish(t)}
                        title={t.is_published ? "Hide from website" : "Publish to website"}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {t.is_published ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            Publish
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={locked || busy}
                        onClick={() => startEdit(t)}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={locked || busy}
                        onClick={() => void handleDelete(t.id)}
                        className="inline-flex h-7 cursor-pointer items-center justify-center rounded border border-rose-200 bg-white px-2 text-rose-600 hover:bg-rose-50"
                        title="Delete testimonial"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < (t.rating || 5)
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
