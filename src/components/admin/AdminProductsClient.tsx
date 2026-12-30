"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Image as ImageIcon,
  Minus,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { inferOfferQuantity } from "@/lib/offer-utils";
import { compressAndUploadImage } from "@/lib/media-upload";
import type { PaginatedResult, Product } from "@/types/store";

const STATUS_PILLS = [
  { key: "all", label: "All Products" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Draft / Inactive" },
] as const;

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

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
  const [shortDescription, setShortDescription] = useState("");
  const [beforeAfterImageUrl, setBeforeAfterImageUrl] = useState("");
  const [longDescription, setLongDescription] = useState("");
  const [uploadingBeforeAfter, setUploadingBeforeAfter] = useState(false);
  const [offers, setOffers] = useState<{ id: string; label: string; price: string; quantity: string }[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingTagValue, setEditingTagValue] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const searchTimerRef = useRef<number | null>(null);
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

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !modalMode && !saving) {
        router.refresh();
      }
    }, 90_000);
    return () => window.clearInterval(timer);
  }, [modalMode, saving, router]);

  const pathname = usePathname() || "/admin/products";
  function navigateFilters(nextQ: string, nextStatus: string) {
    const params = new URLSearchParams();
    params.set("page", "1");
    params.set("limit", String(initialData.limit));
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus !== "all") params.set("status", nextStatus);
    router.push(`${pathname}?${params.toString()}`);
  }

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleInstantSearchChange(val: string) {
    setQ(val);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchTimerRef.current = window.setTimeout(() => {
      navigateFilters(val, status);
    }, 350);
  }

  function openCreateModal() {
    setModalMode("create");
    setEditingId(null);
    setTitle("");
    setSku(`SKU-${101 + products.length}`);
    setCategory("Skincare");
    setPrice("2500");
    setCompareAtPrice("");
    setCostPrice("1000");
    setStock("25");
    setShortDescription("");
    setBeforeAfterImageUrl("");
    setLongDescription("");
    setOffers([]);
    setImages([]);
    setTags([]);
    setTagInput("");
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
    setShortDescription(p.short_description || p.description || "");
    setBeforeAfterImageUrl(p.before_after_image_url || "");
    setLongDescription(p.long_description || "");
    setOffers(
      (p.variants || []).map((v) => ({
        id: v.id,
        label: v.name,
        price: String(Number(p.price) + Number(v.priceDelta || 0)),
        quantity: String(inferOfferQuantity(v)),
      }))
    );
    const initialImgs =
      p.images && p.images.length > 0
        ? p.images
        : p.image_url
          ? [p.image_url]
          : [];
    setImages(initialImgs);
    setTags(Array.isArray(p.tags) ? p.tags : []);
    setTagInput("");
    setIsActive(p.is_active);
    setIsFeatured(p.is_featured);
    setError("");
  }

  async function handleImageFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    setError("");
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const url = await compressAndUploadImage(file, "products", "product");
        setImages((prev) => [...prev, url]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to upload product image.");
      }
    }
  }

  async function handleBeforeAfterFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    setError("");
    setUploadingBeforeAfter(true);
    try {
      const url = await compressAndUploadImage(file, "before-after", "before_after");
      if (url) setBeforeAfterImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload Before & After image.");
    } finally {
      setUploadingBeforeAfter(false);
    }
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function addTag(raw: string) {
    const clean = raw.trim();
    if (!clean) return;
    setTags((prev) =>
      prev.some((t) => t.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
    setTagInput("");
  }

  function renameTag(oldTag: string, nextRaw: string) {
    const clean = nextRaw.trim();
    if (!clean || clean.toLowerCase() === oldTag.toLowerCase()) return;
    setTags((prev) => {
      if (prev.some((t) => t.toLowerCase() === clean.toLowerCase())) return prev;
      return prev.map((t) => (t === oldTag ? clean : t));
    });
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((t) => t !== tag));
  }

  const syncedExistingTags = Array.from(
    new Set(
      products.flatMap((p) => (Array.isArray(p.tags) ? p.tags : [])).filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  async function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    if (locked || !modalMode) return;
    setSaving(true);
    setError("");

    const basePrice = Number(price) || 0;
    const baseStock = Number(stock) || 0;
    const autoSku = sku.trim() || `SKU-${101 + products.length}`;
    const payload = {
      title: title.trim(),
      sku: autoSku,
      category: category.trim() || "General",
      price: basePrice,
      compare_at_price: compareAtPrice.trim() ? Number(compareAtPrice) : null,
      cost_price: Number(costPrice) || 0,
      stock: baseStock,
      description: shortDescription.trim() || longDescription.trim(),
      short_description: shortDescription.trim(),
      long_description: longDescription.trim(),
      before_after_image_url: beforeAfterImageUrl.trim() || null,
      image_url: images[0] || "/images/cat-skincare-serum.jpg",
      images,
      tags,
      variants: offers
        .filter((o) => o.label.trim())
        .map((o, idx) => ({
          id: o.id || `offer-${Date.now()}-${idx}`,
          name: o.label.trim(),
          sku: `${autoSku}-O${idx + 1}`,
          stock: baseStock,
          priceDelta: (Number(o.price) || basePrice) - basePrice,
          quantity: Math.max(1, Math.floor(Number(o.quantity) || 1)),
        })),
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
      await fetch("/api/admin/recycle-bin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "Products",
          item_id: p.id,
          title: p.title,
          payload: p,
        }),
      }).catch(() => {});
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      setConfirmDeleteId(null);
      setNotice(`Deleted "${p.title}" and moved to Recycle Bin.`);
      router.refresh();
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setError(json.error || "Failed to delete product.");
    }
  }

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const activeFilterCount =
    (status !== "all" ? 1 : 0) + (lowStockOnly ? 1 : 0) + (categoryFilter !== "all" ? 1 : 0);

  const visibleProducts = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => {
      if (lowStockOnly && p.stock > 10) return false;
      if (categoryFilter !== "all" && (p.category || "") !== categoryFilter) return false;
      if (!needle) return true;
      return (
        p.title.toLowerCase().includes(needle) ||
        (p.sku || "").toLowerCase().includes(needle) ||
        (p.category || "").toLowerCase().includes(needle)
      );
    });
  }, [products, lowStockOnly, categoryFilter, q]);

  function handleExportCsv() {
    const headers = [
      "SKU",
      "Title",
      "Category",
      "Sale Price",
      "Compare At Price",
      "Cost Price",
      "Stock",
      "Active",
      "Featured",
    ];
    const lines = [
      headers.join(","),
      ...visibleProducts.map((p) =>
        [
          p.sku,
          p.title,
          p.category,
          p.price,
          p.compare_at_price ?? "",
          p.cost_price,
          p.stock,
          p.is_active ? "Yes" : "No",
          p.is_featured ? "Yes" : "No",
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `catalog-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3.5">
      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      {error && !modalMode && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Title Left + Segmented Status Tabs Right */}
        <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-slate-50/70 px-3 py-2.5 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 shrink-0">
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Products
            </h1>
            <span className="text-xs text-slate-500 tabular-nums">
              ({visibleProducts.length}/{initialData.total})
            </span>
          </div>
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100/80 p-1">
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
                  className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
                lowStockOnly
                  ? "bg-amber-500 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              Low Stock (&le; 10)
            </button>
          </div>
        </div>

        {/* Instant Auto-Finder Search + Filter Icon + Right Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-[180px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                inputMode="search"
                value={q}
                onChange={(e) => handleInstantSearchChange(e.target.value)}
                placeholder="Search title, SKU, or category..."
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                title="Filter Products"
                aria-label="Filter products"
                className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                  filterOpen || activeFilterCount > 0
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {filterOpen && (
                <div className="absolute left-0 z-40 mt-2 w-60 space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl sm:left-auto sm:right-0">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">Filter Products</span>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus("all");
                        setLowStockOnly(false);
                        setCategoryFilter("all");
                        navigateFilters(q, "all");
                      }}
                      className="text-[11px] font-medium text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">Status</label>
                    <select
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value);
                        navigateFilters(q, e.target.value);
                      }}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      {STATUS_PILLS.map((pill) => (
                        <option key={pill.key} value={pill.key}>{pill.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">Category</label>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="all">All Categories</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={visibleProducts.length === 0}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-yellow-400 bg-yellow-400 px-3 text-xs font-semibold text-slate-950 shadow-xs transition-colors hover:bg-yellow-500 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={openCreateModal}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-blue-600 bg-blue-600 px-3.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Product
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Pricing &amp; Margin</th>
                <th className="px-4 py-2.5">Quick Stock</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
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
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image_url || "/images/cat-skincare-serum.jpg"}
                            alt={p.title}
                            className="h-10 w-10 shrink-0 rounded-md border border-slate-200 bg-slate-100 object-cover"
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
                                className="cursor-pointer rounded p-0.5 transition hover:bg-amber-50 disabled:opacity-50"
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
                        <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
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
                      <td className="px-4 py-3 tabular-nums">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={locked || p.stock <= 0}
                            onClick={() =>
                              handlePatchProduct(p, { stock: Math.max(0, p.stock - 1) })
                            }
                            title="Decrease stock by 1"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span
                            className={`inline-flex min-w-[68px] justify-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              p.stock <= 0
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : p.stock <= 10
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {p.stock <= 0 ? "Out" : `${p.stock} left`}
                          </span>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => handlePatchProduct(p, { stock: p.stock + 1 })}
                            title="Restock +1"
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => handlePatchProduct(p, { is_active: !p.is_active })}
                          className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition disabled:opacity-50 ${
                            p.is_active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {p.is_active ? "Active" : "Draft"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => openEditModal(p)}
                            title="Edit product"
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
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
                                className="h-7 cursor-pointer rounded-md border border-rose-600 bg-rose-600 px-2 text-[11px] font-medium text-white hover:bg-rose-700"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-7 cursor-pointer rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 hover:bg-slate-50"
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
                              className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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

        {paginationFooter}
      </div>

      {/* DMS Modal for Create / Edit Product */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[1px]">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {modalMode === "edit" ? "Edit Product" : "Add Store Product"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {modalMode === "edit"
                    ? "Update catalog details, pricing, stock, and storefront visibility."
                    : "Create a new product in your tenant catalog."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="space-y-3.5 overflow-y-auto p-5">
              <div>
                <label className="block text-xs font-medium text-slate-700">Title *</label>
                <input
                  type="text"
                  inputMode="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Saffron Radiance Elixir"
                  className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Sales Strategy &amp; Multi-Offer Buttons
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Single Unit uses Sale Price ({currency} {price || 0}). Enter per-unit price &amp; total Qty — Buy X Get Y offers automatically multiply by paid qty X.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setOffers((prev) => [
                          ...prev,
                          {
                            id: `offer-${Date.now()}`,
                            label: "Buy 1 Get 1 Free",
                            price: price || "2500",
                            quantity: "2",
                          },
                        ])
                      }
                      className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                    >
                      + Buy 1 Get 1 Free
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOffers((prev) => [
                          ...prev,
                          {
                            id: `offer-${Date.now()}`,
                            label: "",
                            price: price || "2500",
                            quantity: "1",
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-900"
                    >
                      <Plus className="h-3 w-3" />
                      Add Offer
                    </button>
                  </div>
                </div>

                {offers.length > 0 && (
                  <div className="space-y-2">
                    {offers.map((offer, idx) => (
                      <div key={offer.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={offer.label}
                          onChange={(e) =>
                            setOffers((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, label: e.target.value } : o
                              )
                            )
                          }
                          placeholder="Offer label (e.g. Buy 1 Get 1 Free)"
                          className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          min={0}
                          value={offer.price}
                          onChange={(e) =>
                            setOffers((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, price: e.target.value } : o
                              )
                            )
                          }
                          placeholder={`Price (${currency})`}
                          className="h-8 w-24 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          min={1}
                          value={offer.quantity}
                          onChange={(e) =>
                            setOffers((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, quantity: e.target.value } : o
                              )
                            )
                          }
                          title="Order Quantity"
                          placeholder="Qty"
                          className="h-8 w-16 rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setOffers((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <ImageIcon className="h-4 w-4 text-blue-600" />
                    <span>Product Images</span>
                  </label>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                    {images.length} {images.length === 1 ? "image" : "images"} added
                  </span>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-white px-4 py-4 text-center transition hover:border-blue-400 hover:bg-blue-50/30">
                  <Upload className="h-5 w-5 text-blue-600" />
                  <span className="mt-1.5 text-xs font-medium text-slate-700">
                    Click to upload images from your computer
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-400">
                    Size check: min 300×225px, auto-fitted to 800×600px (4:3). #1 shows first on the website.
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageFilesChange}
                    className="hidden"
                  />
                </label>

                {images.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {images.map((imgSrc, idx) => (
                      <div
                        key={`${idx}-${imgSrc.slice(0, 24)}`}
                        className={`group relative overflow-hidden rounded-lg border bg-white p-1.5 ${
                          idx === 0 ? "border-blue-500 ring-1 ring-blue-500/30" : "border-slate-200"
                        }`}
                      >
                        <div className="relative aspect-square overflow-hidden rounded-md bg-slate-100">
                          <img
                            src={imgSrc}
                            alt={`Product ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <span
                            className={`absolute left-1 top-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              idx === 0
                                ? "bg-blue-600 text-white"
                                : "bg-slate-900/75 text-white"
                            }`}
                          >
                            #{idx + 1} {idx === 0 ? "Primary" : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            title="Remove image"
                            className="absolute right-1 top-1 rounded bg-rose-600/90 p-1 text-white opacity-90 transition hover:bg-rose-700"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            title="Move earlier"
                            className="flex-1 rounded border border-slate-200 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <ArrowLeft className="mx-auto h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            title="Move later"
                            className="flex-1 rounded border border-slate-200 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <ArrowRight className="mx-auto h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Tag className="h-3.5 w-3.5 text-blue-600" />
                  <span>Tags (Searchable)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    placeholder="Type a tag and press Enter..."
                    className="h-8 flex-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(tagInput)}
                    className="rounded-md bg-slate-800 px-3 text-xs font-medium text-white hover:bg-slate-900"
                  >
                    Add
                  </button>
                  {syncedExistingTags.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) addTag(e.target.value);
                      }}
                      className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">Select saved tag...</option>
                      {syncedExistingTags
                        .filter((t) => !tags.some((x) => x.toLowerCase() === t.toLowerCase()))
                        .map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tags.map((t) =>
                      editingTag === t ? (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-full border border-blue-500 bg-white px-2 py-0.5 text-[11px]"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editingTagValue}
                            onChange={(e) => setEditingTagValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                renameTag(t, editingTagValue);
                                setEditingTag(null);
                              } else if (e.key === "Escape") {
                                setEditingTag(null);
                              }
                            }}
                            className="w-24 bg-transparent text-[11px] text-slate-800 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              renameTag(t, editingTagValue);
                              setEditingTag(null);
                            }}
                            className="text-emerald-600 hover:text-emerald-700"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        </span>
                      ) : (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-medium text-white"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            title="Rename tag"
                            onClick={() => {
                              setEditingTag(t);
                              setEditingTagValue(t);
                            }}
                            className="rounded-full p-0.5 hover:bg-blue-700"
                          >
                            <Pencil className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            title="Remove tag"
                            onClick={() => removeTag(t)}
                            className="rounded-full hover:bg-blue-700"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      )
                    )}
                  </div>
                )}
                {syncedExistingTags.filter(
                  (t) => !tags.some((x) => x.toLowerCase() === t.toLowerCase())
                ).length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {syncedExistingTags
                      .filter((t) => !tags.some((x) => x.toLowerCase() === t.toLowerCase()))
                      .map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => addTag(t)}
                          className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100"
                        >
                          + {t}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Concise summary shown on product cards and top of product page..."
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                    <span>Before &amp; After Effect</span>
                    <span className="text-[10px] font-normal text-slate-500">(1200×675px · 16:9)</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-50">
                    <Upload className="h-3 w-3" />
                    <span>{uploadingBeforeAfter ? "Uploading..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBeforeAfterFileChange}
                      disabled={uploadingBeforeAfter}
                      className="hidden"
                    />
                  </label>
                </div>

                {beforeAfterImageUrl ? (
                  <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                    <img
                      src={beforeAfterImageUrl}
                      alt="Before & After Effect"
                      className="max-h-36 w-full rounded object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setBeforeAfterImageUrl("")}
                      title="Remove Before & After Effect image"
                      className="absolute right-2.5 top-2.5 rounded-full bg-rose-600 p-1 text-white shadow-xs hover:bg-rose-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Optional comparison visual displayed between Short Description and Long Description.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Long Description
                </label>
                <textarea
                  rows={4}
                  value={longDescription}
                  onChange={(e) => setLongDescription(e.target.value)}
                  placeholder="Detailed ingredients, usage steps, clinical benefits, and care instructions..."
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                  />
                  <span>Active on storefront</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                  />
                  <span>Featured item</span>
                </label>
              </div>

              {error && (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="h-9 cursor-pointer rounded-md border border-rose-600 bg-rose-600 px-3.5 text-xs font-medium text-white shadow-xs hover:bg-rose-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`h-9 cursor-pointer rounded-md border px-4 text-xs font-medium text-white shadow-xs disabled:opacity-50 ${
                    modalMode === "edit"
                      ? "border-emerald-600 bg-emerald-600 hover:bg-emerald-700"
                      : "border-blue-600 bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  {saving ? "Saving..." : modalMode === "edit" ? "Save" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
