"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type { StorePage } from "@/types/store";

export function AdminPagesClient({
  initialPages,
  locked,
}: {
  initialPages: StorePage[];
  locked: boolean;
}) {
  const router = useRouter();
  const [pages, setPages] = useState<StorePage[]>(initialPages);
  const [selectedSlug, setSelectedSlug] = useState(initialPages[0]?.slug || "home");
  const current = pages.find((p) => p.slug === selectedSlug) ?? pages[0];

  const [title, setTitle] = useState(current?.title || "Home");
  const [seoTitle, setSeoTitle] = useState(current?.seo_title || "");
  const [blocksJson, setBlocksJson] = useState(
    JSON.stringify(current?.blocks ?? [], null, 2)
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  function selectPage(page: StorePage) {
    setSelectedSlug(page.slug);
    setTitle(page.title);
    setSeoTitle(page.seo_title || "");
    setBlocksJson(JSON.stringify(page.blocks ?? [], null, 2));
    setMessage("");
    setError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (locked || !current) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const parsedBlocks = JSON.parse(blocksJson);
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: current.slug,
          title,
          seo_title: seoTitle,
          is_published: true,
          blocks: parsedBlocks,
        }),
      });
      const json = (await res.json()) as { page?: StorePage; error?: string };
      if (!res.ok || !json.page) {
        setError(json.error || "Failed to save page.");
        return;
      }
      setPages((prev) => prev.map((p) => (p.slug === json.page!.slug ? json.page! : p)));
      setMessage("Page blocks saved successfully.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON blocks.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <p className="px-2 text-xs font-semibold text-slate-500">Storefront Pages</p>
        {pages.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPage(p)}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium ${
              selectedSlug === p.slug
                ? "bg-slate-900 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span>{p.title}</span>
            <code className="text-[10px] opacity-75">/{p.slug}</code>
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-3"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Page Title</label>
            <input
              type="text"
              inputMode="text"
              value={title}
              disabled={locked}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">SEO Title</label>
            <input
              type="text"
              inputMode="text"
              value={seoTitle}
              disabled={locked}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Page Builder Blocks (JSON)
          </label>
          <textarea
            rows={14}
            value={blocksJson}
            disabled={locked}
            onChange={(e) => setBlocksJson(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs disabled:opacity-60"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={locked || saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:bg-slate-300"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Publish Changes"}
        </button>
      </form>
    </div>
  );
}
