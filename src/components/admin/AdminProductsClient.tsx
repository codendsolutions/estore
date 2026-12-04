"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { PaginatedResult, Product } from "@/types/store";

const PRESET_IMAGES = [
  { label: "Serum", url: "/images/cat-skincare-serum.jpg" },
  { label: "Cleanser", url: "/images/cat-cleanser.jpg" },
  { label: "Moisturizer", url: "/images/cat-moisturizer.jpg" },
  { label: "Sunscreen", url: "/images/cat-sunscreen.jpg" },
  { label: "Hero Beauty", url: "/images/hero-beauty.jpg" },
];

const STATUS_PILLS = [
  { key: "all", label: "All Products" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Draft / Inactive" },
] as const;

export function AdminProductsClient({
  initialData,
  currency,
  locked,
  initialQuery,
  paginationFooter,
}: {
  initialData: PaginatedResult<Product>;
  currency: string;
  locked: boolean;
  initialQuery: { q: string; status: string };
  paginationFooter: React.ReactNode;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialData.items);
  const [q, setQ] = useState(initialQuery.q);
  const [status, setStatus] = useState(initialQuery.status);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Skincare");
  const [price, setPrice] = useState("2500");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [costPrice, setCostPrice] = useState("1000");
  const [stock, setStock] = useState("25");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/cat-skincare-serum.jpg");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setProducts(initialData.items);
  }, [initialData.items]);

  useEffect(() => {
    setQ(initialQuery.q);
    setStatus(initialQuery.status);
  }, [initialQuery.q, initialQuery.status]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  function navigateFilters(nextQ: string, nextStatus: string) {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(initialData.limit));
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus !== "all") params.set("status", nextStatus);
    router.push(`/admin/products?${params.toString()}`);
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    navigateFilters(q, status);
  }

  function openCreateModal() {
    setModalMode("create");
    setEditingId(null);
    setTitle("");
    setSku("");
    setCategory("Skincare");
    setPrice("2500");
    setCompareAtPrice("");
    setCostPrice("1000");
    setStock("25");
    setDescription("");
    setImageUrl("/images/cat-skincare-serum.jpg");
    setIsActive(true);
    setIsFeatured(false);
    setError("");
  }

  function openEditModal(p: Product) {
    setModalMode("edit");
    setEditingId(p.id);
    setTitle(p.title);
    setSku(p.sku);
    setCategory(p.category);
    setPrice(String(p.price));
    setCompareAtPrice(p.compare_at_price != null ? String(p.compare_at_price) : "");
    setCostPrice(String(p.cost_price));
    setStock(String(p.stock));
    setDescription(p.description || "");
    setImageUrl(p.image_url || "/images/cat-skincare-serum.jpg");
    setIsActive(p.is_active);
    setIsFeatured(p.is_featured);
    setError("");
  }

  async function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    if (locked || !modalMode) return;
    setSaving(true);
    setError("");

    const payload = {
      title: title.trim(),
      sku: sku.trim(),
      category: category.trim() || "General",
      price: Number(price) || 0,
      compare_at_price: compareAtPrice.trim() ? Number(compareAtPrice) : null,
      cost_price: Number(costPrice) || 0,
      stock: Number(stock) || 0,
      description: description.trim(),
      image_url: imageUrl.trim() || "/images/cat-skincare-serum.jpg",
      is_active: isActive,
      is_featured: isFeatured,
    };

    try {
      const url =
        modalMode === "edit" && editingId
          ? `/api/admin/products/${editingId}`
          : "/api/admin/products";
      const method = modalMode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { product?: Product; error?: string };
      if (!res.ok || !json.product) {
        setError(json.error || "Failed to save product.");
        return;
      }

      if (modalMode === "edit") {
        setProducts((prev) =>
          prev.map((item) => (item.id === json.product!.id ? json.product! : item))
        );
        setNotice(`Updated "${json.product.title}".`);
      } else {
        setProducts((prev) => [json.product!, ...prev]);
        setNotice(`Added "${json.product.title}".`);
      }
      setModalMode(null);
      setEditingId(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handlePatchProduct(p: Product, patch: Partial<Product>) {
    if (locked) return;
    setError("");
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = (await res.json()) as { product?: Product; error?: string };
    if (res.ok && json.product) {
      setProducts((prev) => prev.map((item) => (item.id === p.id ? json.product! : item)));
      router.refresh();
    } else if (json.error) {
      setError(json.error);
    }
  }

  async function handleDelete(p: Product) {
    if (locked) return;
    setError("");
    const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      setConfirmDeleteId(null);
      setNotice(`Deleted "${p.title}".`);
      router.refresh();
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setError(json.error || "Failed to delete product.");
    }
  }

  const visibleProducts = lowStockOnly
    ? products.filter((p) => p.stock <= 10)
    : products;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={applyFilters} className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                inputMode="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, SKU, or category..."
                className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-slate-900"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            disabled={locked}
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-slate-800 disabled:bg-slate-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_PILLS.map((pill) => {
              const active = status === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setStatus(pill.key);
                    navigateFilters(q, pill.key);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                lowStockOnly
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Low Stock (&le; 10)
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Showing {visibleProducts.length} of {initialData.total} products
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      {error && !modalMode && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Pricing &amp; Margin</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Visibility</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                visibleProducts.map((p) => {
                  const margin =
                    p.price > 0 ? Math.round(((p.price - p.cost_price) / p.price) * 100) : 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image_url || "/images/cat-skincare-serum.jpg"}
                            alt={p.title}
                            className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 bg-slate-100 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-slate-900">{p.title}</p>
                              <button
                                type="button"
                                disabled={locked}
                                title={p.is_featured ? "Featured product" : "Mark as featured"}
                                onClick={() =>
                                  handlePatchProduct(p, { is_featured: !p.is_featured })
                                }
                                className="rounded p-0.5 transition hover:bg-amber-50 disabled:opacity-50"
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    p.is_featured
                                      ? "fill-amber-400 text-amber-500"
                                      : "text-slate-300"
                                  }`}
                                />
                              </button>
                            </div>
                            <p className="font-mono text-[11px] text-slate-500">SKU: {p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {formatCurrency(p.price, currency)}
                          </span>
                          {p.compare_at_price != null && p.compare_at_price > p.price && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatCurrency(p.compare_at_price, currency)}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Cost: {formatCurrency(p.cost_price, currency)} ·{" "}
                          <span className="font-medium text-emerald-700">{margin}% margin</span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            p.stock <= 0
                              ? "bg-red-100 text-red-700"
                              : p.stock <= 10
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => handlePatchProduct(p, { is_active: !p.is_active })}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                            p.is_active
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {p.is_active ? "Active" : "Draft"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => openEditModal(p)}
                            title="Edit product"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          {confirmDeleteId === p.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={locked}
                                onClick={() => handleDelete(p)}
                                className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => setConfirmDeleteId(p.id)}
                              title="Delete product"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {paginationFooter}

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {modalMode === "edit" ? "Edit Product" : "Add Store Product"}
                </h2>
                <p className="text-xs text-slate-500">
                  {modalMode === "edit"
                    ? "Update catalog details, pricing, stock, and storefront visibility."
                    : "Create a new product in your tenant catalog."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Title *</label>
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Saffron Radiance Elixir"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">SKU *</label>
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="SKU-101"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category *</label>
                  <input
                    type="text"
                    inputMode="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Stock Qty *</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Sale Price ({currency}) *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Compare At ({currency})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Cost Price ({currency}) *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    required
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start gap-3">
                  <img
                    src={imageUrl || "/images/cat-skincare-serum.jpg"}
                    alt="Preview"
                    className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <label className="flex items-center gap-1 text-xs font-medium text-slate-700">
                        <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
                        <span>Image URL</span>
                      </label>
                      <input
                        type="text"
                        inputMode="url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-slate-900"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {PRESET_IMAGES.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setImageUrl(preset.url)}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                            imageUrl === preset.url
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe ingredients, benefits, sizing, or care details..."
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900"
                  />
                  <span>Active on storefront</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900"
                  />
                  <span>Featured item</span>
                </label>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:bg-slate-300"
                >
                  {saving
                    ? "Saving..."
                    : modalMode === "edit"
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
