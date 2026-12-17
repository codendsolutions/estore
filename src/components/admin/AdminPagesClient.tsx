"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Code2,
  Eye,
  LayoutGrid,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { compressAndUploadImage } from "@/lib/media-upload";
import type {
  ContactFormBlockData,
  EditorialCardsBlockData,
  ExtraTextLine,
  FaqBlockData,
  FeatureHighlightsBlockData,
  HeroBannerBlockData,
  InquiryFormBlockData,
  PageBlock,
  PageBlockType,
  ProductGridBlockData,
  RichTextBlockData,
  StorePage,
  TextFieldStyle,
} from "@/types/store";

function applyInlineBoldToggle(
  text: string,
  start: number,
  end: number
): string | null {
  if (start >= end || start < 0 || end > text.length) return null;
  const selected = text.slice(start, end);
  if (!selected.trim()) return null;
  if (selected.startsWith("**") && selected.endsWith("**") && selected.length > 4) {
    return `${text.slice(0, start)}${selected.slice(2, -2)}${text.slice(end)}`;
  }
  return `${text.slice(0, start)}**${selected}**${text.slice(end)}`;
}

function FieldStyleBar({
  value,
  disabled,
  onChange,
  onBoldAction,
}: {
  value?: TextFieldStyle;
  disabled?: boolean;
  onChange: (next: TextFieldStyle) => void;
  onBoldAction?: () => boolean;
}) {
  const sizes: { key: NonNullable<TextFieldStyle["size"]>; label: string }[] = [
    { key: "sm", label: "S" },
    { key: "base", label: "M" },
    { key: "lg", label: "L" },
    { key: "xl", label: "XL" },
  ];
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      <select
        value={value?.fontFamily || "default"}
        disabled={disabled}
        onChange={(e) =>
          onChange({
            ...value,
            fontFamily:
              e.target.value === "default"
                ? undefined
                : (e.target.value as TextFieldStyle["fontFamily"]),
          })
        }
        className="h-6 rounded border border-slate-200 bg-slate-50 px-1 text-[10px] text-slate-700"
        title="Font Style"
      >
        <option value="default">Font: Default</option>
        <option value="sans">Sans</option>
        <option value="serif">Serif / Editorial</option>
        <option value="mono">Mono</option>
      </select>
      <div className="inline-flex overflow-hidden rounded border border-slate-200 bg-slate-50">
        {sizes.map((s) => (
          <button
            key={s.key}
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({ ...value, size: value?.size === s.key ? undefined : s.key })
            }
            className={`px-1.5 py-0.5 text-[10px] font-medium transition ${
              value?.size === s.key
                ? "bg-slate-800 text-white"
                : "text-slate-600 hover:bg-white"
            }`}
            title={`Text size: ${s.label}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (onBoldAction && onBoldAction()) return;
          onChange({ ...value, bold: !value?.bold });
        }}
        className={`rounded border px-1.5 py-0.5 text-[10px] font-bold transition ${
          value?.bold
            ? "border-slate-800 bg-slate-800 text-white"
            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
        }`}
        title="Bold (highlight words inside box to bold only selected words, or click to bold all)"
      >
        B
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange({ ...value, italic: !value?.italic })}
        className={`rounded border px-1.5 py-0.5 text-[10px] italic transition ${
          value?.italic
            ? "border-slate-800 bg-slate-800 text-white"
            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
        }`}
        title="Italic"
      >
        I
      </button>
      <div className="inline-flex overflow-hidden rounded border border-slate-200 bg-slate-50">
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange({ ...value, align: value?.align === "left" ? undefined : "left" })
          }
          className={`p-1 transition ${
            value?.align === "left"
              ? "bg-slate-800 text-white"
              : "text-slate-600 hover:bg-white"
          }`}
          title="Align Left"
        >
          <AlignLeft className="h-3 w-3" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange({ ...value, align: value?.align === "center" ? undefined : "center" })
          }
          className={`p-1 transition ${
            value?.align === "center"
              ? "bg-slate-800 text-white"
              : "text-slate-600 hover:bg-white"
          }`}
          title="Align Center"
        >
          <AlignCenter className="h-3 w-3" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange({ ...value, align: value?.align === "right" ? undefined : "right" })
          }
          className={`p-1 transition ${
            value?.align === "right"
              ? "bg-slate-800 text-white"
              : "text-slate-600 hover:bg-white"
          }`}
          title="Align Right"
        >
          <AlignRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

function SectionAppearanceControls({
  bgColor,
  extraLines,
  locked,
  onChangeBg,
  onChangeExtraLines,
}: {
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  locked: boolean;
  onChangeBg: (next: string | undefined) => void;
  onChangeExtraLines: (next: ExtraTextLine[]) => void;
}) {
  const lines = extraLines ?? [];
  return (
    <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-600">Section Background:</span>
          <input
            type="color"
            disabled={locked}
            value={bgColor && bgColor !== "transparent" && bgColor.startsWith("#") ? bgColor : "#f6f2ea"}
            onChange={(e) => onChangeBg(e.target.value)}
            className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
            title="Pick section background color"
          />
          <button
            type="button"
            disabled={locked}
            onClick={() => onChangeBg(bgColor === "transparent" ? undefined : "transparent")}
            className={`rounded border px-2 py-0.5 text-[10px] font-medium transition ${
              bgColor === "transparent"
                ? "border-slate-800 bg-slate-800 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            Transparent
          </button>
          {bgColor && (
            <button
              type="button"
              disabled={locked}
              onClick={() => onChangeBg(undefined)}
              className="text-[10px] text-slate-500 underline hover:text-slate-800"
            >
              Theme Default
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={locked}
          onClick={() =>
            onChangeExtraLines([
              ...lines,
              { id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: "" },
            ])
          }
          className="inline-flex h-6 cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
        >
          <Plus className="h-3 w-3" />
          Add More Line
        </button>
      </div>

      {lines.length > 0 && (
        <div className="space-y-2 rounded-md border border-slate-200 bg-white p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Extra Text Lines (Highlight words &amp; click B to bold selected text)
          </p>
          {lines.map((line, lineIdx) => (
            <ExtraLineRow
              key={line.id}
              line={line}
              locked={locked}
              onChange={(nextLine) =>
                onChangeExtraLines(lines.map((it, i) => (i === lineIdx ? nextLine : it)))
              }
              onDelete={() => onChangeExtraLines(lines.filter((_, i) => i !== lineIdx))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ExtraLineRow({
  line,
  locked,
  onChange,
  onDelete,
}: {
  line: ExtraTextLine;
  locked: boolean;
  onChange: (next: ExtraTextLine) => void;
  onDelete: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="space-y-1 rounded border border-slate-100 bg-slate-50/70 p-2">
      <div className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="text"
          value={line.text}
          disabled={locked}
          placeholder="Enter extra text line..."
          onChange={(e) => onChange({ ...line, text: e.target.value })}
          className="h-7 min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 text-xs"
        />
        <button
          type="button"
          disabled={locked}
          onClick={onDelete}
          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          title="Remove line"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <FieldStyleBar
        value={line.style}
        disabled={locked}
        onBoldAction={() => {
          const el = inputRef.current;
          if (!el) return false;
          const nextText = applyInlineBoldToggle(
            line.text,
            el.selectionStart ?? 0,
            el.selectionEnd ?? 0
          );
          if (!nextText) return false;
          onChange({ ...line, text: nextText });
          return true;
        }}
        onChange={(nextStyle) => onChange({ ...line, style: nextStyle })}
      />
    </div>
  );
}

const BLOCK_LABELS: Record<PageBlockType, string> = {
  hero_banner: "Hero Banner",
  editorial_cards: "Editorial Cards",
  product_grid: "Product Grid",
  feature_highlights: "Feature Highlights",
  rich_text: "Rich Text",
  faq: "FAQ Accordion",
  contact_form: "Contact Info & Map",
  inquiry_form: "Inquiry Form",
};

function createDefaultBlock(type: PageBlockType): PageBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "hero_banner":
      return {
        id,
        type,
        data: {
          badge: "Featured Collection",
          headline: "Crafted for Everyday Rituals",
          subheadline: "Discover our signature essentials formulated for clarity and comfort.",
          ctaLabel: "Shop Collection",
          ctaHref: "/products",
          imageUrl: "/images/hero-beauty.jpg",
        },
      };
    case "editorial_cards":
      return {
        id,
        type,
        data: {
          title: "Explore Categories",
          items: [
            {
              title: "Daily Serums",
              description: "Lightweight active formulas for balanced skin.",
              imageUrl: "/images/cat-skincare-serum.jpg",
              ctaLabel: "Shop Serums",
              ctaHref: "/products",
            },
          ],
        },
      };
    case "product_grid":
      return {
        id,
        type,
        data: {
          title: "Best Sellers",
          subtitle: "Customer favorites restocked weekly.",
          limit: 8,
          onlyFeatured: false,
          categoryFilter: "",
        },
      };
    case "feature_highlights":
      return {
        id,
        type,
        data: {
          title: "Why Customers Choose Us",
          items: [
            {
              title: "Fast Nationwide Delivery",
              description: "Dispatched within 24 hours across major cities.",
              icon: "shipping",
            },
          ],
        },
      };
    case "rich_text":
      return {
        id,
        type,
        data: {
          title: "Our Story",
          body: "Share your brand story, craft philosophy, or policy details here.",
        },
      };
    case "faq":
      return {
        id,
        type,
        data: {
          title: "Frequently Asked Questions",
          items: [
            {
              question: "How long does shipping take?",
              answer: "Orders typically arrive in 2-4 business days.",
            },
          ],
        },
      };
    case "contact_form":
      return {
        id,
        type,
        data: {
          heading: "Get In Touch With Us",
          subheading: "We Are Here For You",
          description:
            "For more info or inquiry about our products, please feel free to get in touch with us.",
          address: "Lahore, Pakistan",
          phone: "+92 300 0000000",
          email: "support@store.com",
          mapEmbedUrl: "https://www.google.com/maps?q=Lahore,Pakistan&output=embed",
          formHeading: "We Want To Hear From You",
        },
      };
    case "inquiry_form":
      return {
        id,
        type,
        data: {
          formHeading: "We Want To Hear From You",
        },
      };
  }
}

export function AdminPagesClient({
  initialPages,
  locked,
  initialSelectedSlug,
}: {
  initialPages: StorePage[];
  locked: boolean;
  initialSelectedSlug?: string;
}) {
  const router = useRouter();
  const [pages, setPages] = useState<StorePage[]>(initialPages);
  const [selectedSlug, setSelectedSlug] = useState(
    (initialSelectedSlug && initialPages.some((p) => p.slug === initialSelectedSlug)
      ? initialSelectedSlug
      : initialPages[0]?.slug) || "home"
  );
  const current = pages.find((p) => p.slug === selectedSlug) ?? pages[0];

  const [title, setTitle] = useState(current?.title || "Home");
  const [seoTitle, setSeoTitle] = useState(current?.seo_title || "");
  const [seoDescription, setSeoDescription] = useState(current?.seo_description || "");
  const [isPublished, setIsPublished] = useState(current?.is_published ?? true);
  const [blocks, setBlocks] = useState<PageBlock[]>(current?.blocks ?? []);
  const [blocksJson, setBlocksJson] = useState(
    JSON.stringify(current?.blocks ?? [], null, 2)
  );
  const [editorMode, setEditorMode] = useState<"visual" | "json">("visual");

  const [creatingNew, setCreatingNew] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newTitle, setNewTitle] = useState("");

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  function selectPage(page: StorePage) {
    setSelectedSlug(page.slug);
    setTitle(page.title);
    setSeoTitle(page.seo_title || "");
    setSeoDescription(page.seo_description || "");
    setIsPublished(page.is_published);
    setBlocks(page.blocks ?? []);
    setBlocksJson(JSON.stringify(page.blocks ?? [], null, 2));
    setMessage("");
    setError("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("page", page.slug);
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    }
  }

  function syncBlocks(next: PageBlock[]) {
    setBlocks(next);
    setBlocksJson(JSON.stringify(next, null, 2));
  }

  function switchMode(nextMode: "visual" | "json") {
    setError("");
    if (nextMode === "visual" && editorMode === "json") {
      try {
        const parsed = JSON.parse(blocksJson) as PageBlock[];
        if (!Array.isArray(parsed)) {
          setError("Blocks JSON must be an array.");
          return;
        }
        setBlocks(parsed);
        setEditorMode("visual");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid JSON blocks.");
      }
      return;
    }
    if (nextMode === "json" && editorMode === "visual") {
      setBlocksJson(JSON.stringify(blocks, null, 2));
    }
    setEditorMode(nextMode);
  }

  function updateBlockData<T>(idx: number, nextData: T) {
    syncBlocks(
      blocks.map((blk, i) => (i === idx ? ({ ...blk, data: nextData } as PageBlock) : blk))
    );
  }

  function moveBlock(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    syncBlocks(copy);
  }

  function removeBlock(idx: number) {
    syncBlocks(blocks.filter((_, i) => i !== idx));
  }

  async function handleCreateNewPage(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;
    const cleanSlug = newSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!cleanSlug || !newTitle.trim()) {
      setError("Provide both a page title and URL slug.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const starterBlocks = [createDefaultBlock("rich_text")];
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: cleanSlug,
          title: newTitle.trim(),
          seo_title: newTitle.trim(),
          is_published: true,
          blocks: starterBlocks,
        }),
      });
      const json = (await res.json()) as { page?: StorePage; error?: string };
      if (!res.ok || !json.page) {
        setError(json.error || "Failed to create page.");
        return;
      }
      setPages((prev) => {
        const exists = prev.some((p) => p.slug === json.page!.slug);
        return exists
          ? prev.map((p) => (p.slug === json.page!.slug ? json.page! : p))
          : [...prev, json.page!];
      });
      selectPage(json.page);
      setCreatingNew(false);
      setNewSlug("");
      setNewTitle("");
      setMessage(`Created /${json.page.slug}.`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (locked || !current) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      let payloadBlocks = blocks;
      if (editorMode === "json") {
        const parsed = JSON.parse(blocksJson);
        if (!Array.isArray(parsed)) {
          setError("Blocks JSON must be an array.");
          setSaving(false);
          return;
        }
        payloadBlocks = parsed as PageBlock[];
        setBlocks(payloadBlocks);
      }

      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: current.slug,
          title: title.trim() || current.title,
          seo_title: seoTitle.trim() || null,
          seo_description: seoDescription.trim() || null,
          is_published: isPublished,
          blocks: payloadBlocks,
        }),
      });
      const json = (await res.json()) as { page?: StorePage; error?: string };
      if (!res.ok || !json.page) {
        setError(json.error || "Failed to save page.");
        return;
      }
      setPages((prev) => prev.map((p) => (p.slug === json.page!.slug ? json.page! : p)));
      setMessage("Page content saved and published.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON blocks.");
    } finally {
      setSaving(false);
    }
  }

  const [announcementText, setAnnouncementText] = useState("");
  const [announcementBg, setAnnouncementBg] = useState("#1d4332");
  const [announcementSpeed, setAnnouncementSpeed] = useState("18");
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);
  const [announcementNotice, setAnnouncementNotice] = useState("");

  useEffect(() => {
    const savedSpeed = typeof window !== "undefined" ? localStorage.getItem("announcement_speed") : null;
    if (savedSpeed) setAnnouncementSpeed(savedSpeed);
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.theme) {
          if (data.theme.announcement_bar) setAnnouncementText(data.theme.announcement_bar);
          if (data.theme.announcement_bg_color || data.theme.theme_color) {
            setAnnouncementBg(data.theme.announcement_bg_color || data.theme.theme_color);
          }
        }
      })
      .catch(() => {});
  }, []);

  async function saveAnnouncementBar() {
    if (locked) return;
    setSavingAnnouncement(true);
    setAnnouncementNotice("");
    if (typeof window !== "undefined") {
      localStorage.setItem("announcement_speed", announcementSpeed);
    }
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          announcement_bar: announcementText,
          announcement_bg_color: announcementBg,
        }),
      });
      if (res.ok) {
        setAnnouncementNotice("Announcement Bar updated.");
        router.refresh();
      }
    } finally {
      setSavingAnnouncement(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-800">Announcement Bar (Top Website Banner)</p>
            <p className="text-[11px] text-slate-500">
              Update the scrolling announcement text and background color shown at the top of your website.
            </p>
          </div>
          {announcementNotice && (
            <span className="text-[11px] font-medium text-emerald-600">{announcementNotice}</span>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={announcementText}
            disabled={locked}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="e.g. WELCOME TO SKIN ORCHARD • FREE SHIPPING ON ORDERS ABOVE 3000"
            className="h-8 min-w-[240px] flex-1 rounded-md border border-slate-200 px-2.5 text-xs focus:border-blue-500 focus:outline-none"
          />
          <label className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700">
            <span>Bg Color</span>
            <input
              type="color"
              value={announcementBg}
              disabled={locked}
              onChange={(e) => setAnnouncementBg(e.target.value)}
              className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700">
            <span>Speed</span>
            <select
              value={announcementSpeed}
              disabled={locked}
              onChange={(e) => setAnnouncementSpeed(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="30">Slow</option>
              <option value="18">Normal</option>
              <option value="10">Fast</option>
              <option value="6">Very Fast</option>
            </select>
          </label>
          <button
            type="button"
            disabled={locked || savingAnnouncement}
            onClick={saveAnnouncementBar}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingAnnouncement ? "Saving..." : "Save"}</span>
          </button>
        </div>
      </div>

    <div className="grid gap-4 lg:grid-cols-4">
      <div className="h-fit space-y-3 rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-semibold text-slate-700">Storefront Pages</p>
          <button
            type="button"
            disabled={locked}
            onClick={() => setCreatingNew((v) => !v)}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-blue-600 bg-blue-600 px-2 text-[11px] font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-3 w-3" />
            New Page
          </button>
        </div>

        {creatingNew && (
          <form
            onSubmit={handleCreateNewPage}
            className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-2.5"
          >
            <input
              type="text"
              required
              placeholder="Page Title (e.g. Shipping Policy)"
              value={newTitle}
              onChange={(e) => {
                const v = e.target.value;
                setNewTitle(v);
                if (!newSlug || newSlug === newTitle.toLowerCase().replace(/[^a-z0-9-]+/g, "-")) {
                  setNewSlug(
                    v.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "")
                  );
                }
              }}
              className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="slug (e.g. shipping-policy)"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setCreatingNew(false)}
                className="h-7 cursor-pointer rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-7 cursor-pointer rounded-md border border-emerald-600 bg-emerald-600 px-2.5 text-[11px] font-medium text-white hover:bg-emerald-700"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="space-y-1">
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPage(p)}
              className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                selectedSlug === p.slug
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    p.is_published ? "bg-emerald-400" : "bg-slate-400"
                  }`}
                />
                <span className="truncate">{p.title}</span>
              </span>
              <code className="text-[10px] opacity-80">/{p.slug}</code>
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-lg border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div className="flex items-center gap-2.5">
            <code className="rounded bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-700">
              /{current?.slug || "home"}
            </code>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                disabled={locked}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
              />
              <Eye className="h-3 w-3 text-slate-500" />
              <span>{isPublished ? "Published" : "Draft"}</span>
            </label>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-1 text-xs">
            <button
              type="button"
              onClick={() => switchMode("visual")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-all ${
                editorMode === "visual"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Visual Builder
            </button>
            <button
              type="button"
              onClick={() => switchMode("json")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-all ${
                editorMode === "json"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Advanced JSON
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Page Title</label>
            <input
              type="text"
              inputMode="text"
              value={title}
              disabled={locked}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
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
              placeholder="Search result title"
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">SEO Description</label>
            <input
              type="text"
              inputMode="text"
              value={seoDescription}
              disabled={locked}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Meta description"
              className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50"
            />
          </div>
        </div>

        {editorMode === "visual" ? (
          <div className="space-y-3">
            {blocks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No content sections yet. Add a section below to build this page.
              </div>
            ) : (
              blocks.map((block, idx) => (
                <div
                  key={block.id || idx}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                        {BLOCK_LABELS[block.type] || block.type}
                      </span>
                      <span className="text-[11px] text-slate-400">Section #{idx + 1}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={locked || idx === 0}
                        onClick={() => moveBlock(idx, -1)}
                        title="Move up"
                        className="cursor-pointer rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={locked || idx === blocks.length - 1}
                        onClick={() => moveBlock(idx, 1)}
                        title="Move down"
                        className="cursor-pointer rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => removeBlock(idx)}
                        title="Remove section"
                        className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {block.type === "hero_banner" && (
                    <HeroBlockEditor
                      data={block.data}
                      locked={locked}
                      onChange={(next) => updateBlockData<HeroBannerBlockData>(idx, next)}
                    />
                  )}
                  {block.type === "editorial_cards" && (
                    <EditorialCardsEditor
                      data={block.data}
                      locked={locked}
                      onChange={(next) => updateBlockData<EditorialCardsBlockData>(idx, next)}
                    />
                  )}
                  {block.type === "product_grid" && (
                    <ProductGridEditor
                      data={block.data}
                      locked={locked}
                      onChange={(next) => updateBlockData<ProductGridBlockData>(idx, next)}
                    />
                  )}
                  {block.type === "feature_highlights" && (
                    <FeatureHighlightsEditor
                      data={block.data}
                      locked={locked}
                      onChange={(next) => updateBlockData<FeatureHighlightsBlockData>(idx, next)}
                    />
                  )}
                  {block.type === "rich_text" && (
                    <RichTextEditor
                      data={block.data}
                      locked={locked}
                      onChange={(next) => updateBlockData<RichTextBlockData>(idx, next)}
                    />
                  )}
                  {block.type === "faq" && (
                    <FaqEditor
                      data={block.data}
                      locked={locked}
                      onChange={(next) => updateBlockData<FaqBlockData>(idx, next)}
                    />
                  )}
                  {block.type === "inquiry_form" && (
                    <div className="grid gap-3 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Form Heading
                        </label>
                        <input
                          type="text"
                          value={block.data.formHeading || ""}
                          disabled={locked}
                          onChange={(e) =>
                            updateBlockData<InquiryFormBlockData>(idx, {
                              ...block.data,
                              formHeading: e.target.value,
                            })
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Name Field Label
                        </label>
                        <input
                          type="text"
                          value={block.data.nameLabel ?? "Name"}
                          disabled={locked}
                          onChange={(e) =>
                            updateBlockData<InquiryFormBlockData>(idx, {
                              ...block.data,
                              nameLabel: e.target.value,
                            })
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Email Field Label
                        </label>
                        <input
                          type="text"
                          value={block.data.emailLabel ?? "Email *"}
                          disabled={locked}
                          onChange={(e) =>
                            updateBlockData<InquiryFormBlockData>(idx, {
                              ...block.data,
                              emailLabel: e.target.value,
                            })
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Subject Field Label
                        </label>
                        <input
                          type="text"
                          value={block.data.subjectLabel ?? "Subject"}
                          disabled={locked}
                          onChange={(e) =>
                            updateBlockData<InquiryFormBlockData>(idx, {
                              ...block.data,
                              subjectLabel: e.target.value,
                            })
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Message Field Label
                        </label>
                        <input
                          type="text"
                          value={block.data.messageLabel ?? "Message *"}
                          disabled={locked}
                          onChange={(e) =>
                            updateBlockData<InquiryFormBlockData>(idx, {
                              ...block.data,
                              messageLabel: e.target.value,
                            })
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Submit Button Text
                        </label>
                        <input
                          type="text"
                          value={block.data.submitLabel ?? "Submit"}
                          disabled={locked}
                          onChange={(e) =>
                            updateBlockData<InquiryFormBlockData>(idx, {
                              ...block.data,
                              submitLabel: e.target.value,
                            })
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                        />
                      </div>
                    </div>
                  )}
                  {block.type === "contact_form" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-4 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={block.data.showInfo !== false}
                            disabled={locked}
                            onChange={(e) =>
                              updateBlockData<ContactFormBlockData>(idx, {
                                ...block.data,
                                showInfo: e.target.checked,
                              })
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                          />
                          <span>Show &quot;Get In Touch With Us&quot; (Info &amp; Map)</span>
                        </label>
                      </div>

                      {block.data.showInfo !== false && (
                        <div className="grid gap-3 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Section Heading
                            </label>
                            <input
                              type="text"
                              value={block.data.heading}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  heading: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                            <FieldStyleBar
                              value={block.data.fieldStyles?.heading}
                              disabled={locked}
                              onChange={(next) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  fieldStyles: { ...block.data.fieldStyles, heading: next },
                                })
                              }
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Subheading
                            </label>
                            <input
                              type="text"
                              value={block.data.subheading || ""}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  subheading: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                            <FieldStyleBar
                              value={block.data.fieldStyles?.subheading}
                              disabled={locked}
                              onChange={(next) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  fieldStyles: { ...block.data.fieldStyles, subheading: next },
                                })
                              }
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-medium text-slate-600">
                              Description
                            </label>
                            <input
                              type="text"
                              value={block.data.description || ""}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  description: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                            <FieldStyleBar
                              value={block.data.fieldStyles?.description}
                              disabled={locked}
                              onChange={(next) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  fieldStyles: { ...block.data.fieldStyles, description: next },
                                })
                              }
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Address
                            </label>
                            <input
                              type="text"
                              value={block.data.address || ""}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  address: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                            <div className="mt-1.5 flex items-center gap-2">
                              {block.data.addressIconUrl && (
                                <img
                                  src={block.data.addressIconUrl}
                                  alt="Address icon"
                                  className="h-5 w-5 rounded border border-slate-200 object-contain"
                                />
                              )}
                              <label className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100">
                                {block.data.addressIconUrl ? "Change Icon" : "Upload Icon"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={locked}
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    if (!file) return;
                                    const url = await compressAndUploadImage(file, "pages", "icon").catch((err) => {
                                      alert(err instanceof Error ? err.message : "Invalid icon size.");
                                      return "";
                                    });
                                    if (url) {
                                      updateBlockData<ContactFormBlockData>(idx, {
                                        ...block.data,
                                        addressIconUrl: url,
                                      });
                                    }
                                  }}
                                />
                              </label>
                              {block.data.addressIconUrl && (
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    updateBlockData<ContactFormBlockData>(idx, {
                                      ...block.data,
                                      addressIconUrl: "",
                                    })
                                  }
                                  className="text-[10px] text-rose-600 hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Phone
                            </label>
                            <input
                              type="text"
                              value={block.data.phone || ""}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  phone: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                            <div className="mt-1.5 flex items-center gap-2">
                              {block.data.phoneIconUrl && (
                                <img
                                  src={block.data.phoneIconUrl}
                                  alt="Phone icon"
                                  className="h-5 w-5 rounded border border-slate-200 object-contain"
                                />
                              )}
                              <label className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100">
                                {block.data.phoneIconUrl ? "Change Icon" : "Upload Icon"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={locked}
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    if (!file) return;
                                    const url = await compressAndUploadImage(file, "pages", "icon").catch((err) => {
                                      alert(err instanceof Error ? err.message : "Invalid icon size.");
                                      return "";
                                    });
                                    if (url) {
                                      updateBlockData<ContactFormBlockData>(idx, {
                                        ...block.data,
                                        phoneIconUrl: url,
                                      });
                                    }
                                  }}
                                />
                              </label>
                              {block.data.phoneIconUrl && (
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    updateBlockData<ContactFormBlockData>(idx, {
                                      ...block.data,
                                      phoneIconUrl: "",
                                    })
                                  }
                                  className="text-[10px] text-rose-600 hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Email
                            </label>
                            <input
                              type="text"
                              value={block.data.email || ""}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  email: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                            <div className="mt-1.5 flex items-center gap-2">
                              {block.data.emailIconUrl && (
                                <img
                                  src={block.data.emailIconUrl}
                                  alt="Email icon"
                                  className="h-5 w-5 rounded border border-slate-200 object-contain"
                                />
                              )}
                              <label className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100">
                                {block.data.emailIconUrl ? "Change Icon" : "Upload Icon"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={locked}
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    if (!file) return;
                                    const url = await compressAndUploadImage(file, "pages", "icon").catch((err) => {
                                      alert(err instanceof Error ? err.message : "Invalid icon size.");
                                      return "";
                                    });
                                    if (url) {
                                      updateBlockData<ContactFormBlockData>(idx, {
                                        ...block.data,
                                        emailIconUrl: url,
                                      });
                                    }
                                  }}
                                />
                              </label>
                              {block.data.emailIconUrl && (
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    updateBlockData<ContactFormBlockData>(idx, {
                                      ...block.data,
                                      emailIconUrl: "",
                                    })
                                  }
                                  className="text-[10px] text-rose-600 hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Contact Icon Size
                            </label>
                            <select
                              value={block.data.iconSize || "md"}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  iconSize: e.target.value as "sm" | "md" | "lg",
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                            >
                              <option value="sm">Small (14px)</option>
                              <option value="md">Medium (16px)</option>
                              <option value="lg">Large (20px)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600">
                              Google Map Embed URL
                            </label>
                            <input
                              type="text"
                              value={block.data.mapEmbedUrl || ""}
                              disabled={locked}
                              onChange={(e) =>
                                updateBlockData<ContactFormBlockData>(idx, {
                                  ...block.data,
                                  mapEmbedUrl: e.target.value,
                                })
                              }
                              className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {block.data.showForm !== false && (
                        <div className="rounded-md border border-slate-200 bg-white p-3">
                          <label className="block text-[11px] font-medium text-slate-600">
                            Form Heading
                          </label>
                          <input
                            type="text"
                            value={block.data.formHeading || ""}
                            disabled={locked}
                            onChange={(e) =>
                              updateBlockData<ContactFormBlockData>(idx, {
                                ...block.data,
                                formHeading: e.target.value,
                              })
                            }
                            className="mt-1 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  <SectionAppearanceControls
                    bgColor={(block.data as { bgColor?: string }).bgColor}
                    extraLines={(block.data as { extraLines?: ExtraTextLine[] }).extraLines}
                    locked={locked}
                    onChangeBg={(nextBg) =>
                      updateBlockData(idx, {
                        ...block.data,
                        bgColor: nextBg,
                      } as typeof block.data)
                    }
                    onChangeExtraLines={(nextLines) =>
                      updateBlockData(idx, {
                        ...block.data,
                        extraLines: nextLines,
                      } as typeof block.data)
                    }
                  />
                </div>
              ))
            )}

            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                + Add Section Block
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(BLOCK_LABELS) as PageBlockType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={locked}
                    onClick={() => syncBlocks([...blocks, createDefaultBlock(type)])}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                    {BLOCK_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Page Builder Blocks (Raw JSON)
            </label>
            <textarea
              rows={16}
              value={blocksJson}
              disabled={locked}
              onChange={(e) => setBlocksJson(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs focus:border-blue-500 focus:outline-none disabled:opacity-60"
            />
          </div>
        )}

        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {message}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 pt-4">
          <p className="text-xs text-slate-500 tabular-nums">
            {blocks.length} content section(s)
          </p>
          <button
            type="submit"
            disabled={locked || saving}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-emerald-600 bg-emerald-600 px-4 text-xs font-medium text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}

function HeroBlockEditor({
  data,
  locked,
  onChange,
}: {
  data: HeroBannerBlockData;
  locked: boolean;
  onChange: (next: HeroBannerBlockData) => void;
}) {
  const headlineRef = useRef<HTMLInputElement | null>(null);
  const descRef = useRef<HTMLTextAreaElement | null>(null);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Badge</label>
        <input
          type="text"
          value={data.badge || ""}
          disabled={locked}
          onChange={(e) => onChange({ ...data, badge: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.badge}
          disabled={locked}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, badge: next } })
          }
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Headline</label>
        <input
          ref={headlineRef}
          type="text"
          value={data.headline}
          disabled={locked}
          onChange={(e) => onChange({ ...data, headline: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.headline}
          disabled={locked}
          onBoldAction={() => {
            const el = headlineRef.current;
            if (!el) return false;
            const nextText = applyInlineBoldToggle(
              data.headline,
              el.selectionStart ?? 0,
              el.selectionEnd ?? 0
            );
            if (!nextText) return false;
            onChange({ ...data, headline: nextText });
            return true;
          }}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, headline: next } })
          }
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-slate-600">Subheadline</label>
        <input
          type="text"
          value={data.subheadline}
          disabled={locked}
          onChange={(e) => onChange({ ...data, subheadline: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.subheadline}
          disabled={locked}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, subheadline: next } })
          }
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-slate-600">Short Description</label>
        <input
          type="text"
          value={data.shortDescription || ""}
          disabled={locked}
          onChange={(e) => onChange({ ...data, shortDescription: e.target.value })}
          placeholder="Brief highlight..."
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.shortDescription}
          disabled={locked}
          onChange={(next) =>
            onChange({
              ...data,
              fieldStyles: { ...data.fieldStyles, shortDescription: next },
            })
          }
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-slate-600">Description</label>
        <textarea
          ref={descRef}
          rows={2}
          value={data.description || ""}
          disabled={locked}
          onChange={(e) => onChange({ ...data, description: e.target.value })}
          placeholder="Detailed hero description..."
          className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.description}
          disabled={locked}
          onBoldAction={() => {
            const el = descRef.current;
            const current = data.description || "";
            if (!el) return false;
            const nextText = applyInlineBoldToggle(
              current,
              el.selectionStart ?? 0,
              el.selectionEnd ?? 0
            );
            if (!nextText) return false;
            onChange({ ...data, description: nextText });
            return true;
          }}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, description: next } })
          }
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">CTA Label</label>
        <input
          type="text"
          value={data.ctaLabel}
          disabled={locked}
          onChange={(e) => onChange({ ...data, ctaLabel: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">CTA Link</label>
        <input
          type="text"
          value={data.ctaHref}
          disabled={locked}
          onChange={(e) => onChange({ ...data, ctaHref: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-slate-600">
          Banner Image <span className="text-[10px] font-normal text-slate-400">(1200×900px · 4:3)</span>
        </label>
        <div className="mt-1 flex items-center gap-3">
          {data.imageUrl && (
            <img
              src={data.imageUrl}
              alt="Banner preview"
              className="h-12 w-16 rounded border border-slate-200 bg-white object-cover"
            />
          )}
          <label className="inline-flex h-8 cursor-pointer items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <span>{data.imageUrl ? "Change Banner Image" : "Upload Banner Image"}</span>
            <input
              type="file"
              accept="image/*"
              disabled={locked}
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const url = await compressAndUploadImage(file, "pages", "banner").catch((err) => {
                  alert(err instanceof Error ? err.message : "Invalid banner image size.");
                  return "";
                });
                if (url) onChange({ ...data, imageUrl: url });
              }}
            />
          </label>
        </div>
      </div>
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-slate-600">
          Container Background Video (MP4 / WebM)
        </label>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <label className="inline-flex h-8 cursor-pointer items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <span>{data.videoUrl ? "Change Background Video" : "Upload Background Video"}</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/*"
              disabled={locked}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string") {
                    onChange({ ...data, videoUrl: reader.result });
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = "";
              }}
            />
          </label>
          {data.videoUrl && (
            <button
              type="button"
              onClick={() => onChange({ ...data, videoUrl: "" })}
              className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
            >
              Remove Video
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function EditorialCardsEditor({
  data,
  locked,
  onChange,
}: {
  data: EditorialCardsBlockData;
  locked: boolean;
  onChange: (next: EditorialCardsBlockData) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Section Heading</label>
        <input
          type="text"
          value={data.title || ""}
          disabled={locked}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
      </div>
      <div className="space-y-2">
        {data.items.map((item, i) => (
          <div
            key={i}
            className="grid gap-2 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-2"
          >
            <input
              type="text"
              value={item.title}
              disabled={locked}
              placeholder="Card Title"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, title: e.target.value } : it
                  ),
                })
              }
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs"
            />
            <input
              type="text"
              value={item.imageUrl}
              disabled={locked}
              placeholder="Image URL"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, imageUrl: e.target.value } : it
                  ),
                })
              }
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs"
            />
            <input
              type="text"
              value={item.description}
              disabled={locked}
              placeholder="Description"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, description: e.target.value } : it
                  ),
                })
              }
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs sm:col-span-2"
            />
            <input
              type="text"
              value={item.ctaLabel}
              disabled={locked}
              placeholder="CTA Label"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, ctaLabel: e.target.value } : it
                  ),
                })
              }
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={item.ctaHref}
                disabled={locked}
                placeholder="/products"
                onChange={(e) =>
                  onChange({
                    ...data,
                    items: data.items.map((it, idx) =>
                      idx === i ? { ...it, ctaHref: e.target.value } : it
                    ),
                  })
                }
                className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 px-2.5 font-mono text-xs"
              />
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  onChange({ ...data, items: data.items.filter((_, idx) => idx !== i) })
                }
                className="cursor-pointer rounded-md border border-slate-200 px-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          disabled={locked}
          onClick={() =>
            onChange({
              ...data,
              items: [
                ...data.items,
                {
                  title: "New Card",
                  description: "Short editorial summary.",
                  imageUrl: "/images/cat-skincare-serum.jpg",
                  ctaLabel: "Explore",
                  ctaHref: "/products",
                },
              ],
            })
          }
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
        >
          <Plus className="h-3 w-3" />
          Add Editorial Card
        </button>
      </div>
    </div>
  );
}

function ProductGridEditor({
  data,
  locked,
  onChange,
}: {
  data: ProductGridBlockData;
  locked: boolean;
  onChange: (next: ProductGridBlockData) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Grid Title</label>
        <input
          type="text"
          value={data.title}
          disabled={locked}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.title}
          disabled={locked}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, title: next } })
          }
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Subtitle</label>
        <input
          type="text"
          value={data.subtitle || ""}
          disabled={locked}
          onChange={(e) => onChange({ ...data, subtitle: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.subtitle}
          disabled={locked}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, subtitle: next } })
          }
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Max Products</label>
        <input
          type="number"
          min={1}
          max={48}
          value={data.limit}
          disabled={locked}
          onChange={(e) => onChange({ ...data, limit: Number(e.target.value) || 8 })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Category Filter</label>
        <input
          type="text"
          value={data.categoryFilter || ""}
          disabled={locked}
          placeholder="Optional (leave blank for all)"
          onChange={(e) => onChange({ ...data, categoryFilter: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
      </div>
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 sm:col-span-2">
        <input
          type="checkbox"
          checked={Boolean(data.onlyFeatured)}
          disabled={locked}
          onChange={(e) => onChange({ ...data, onlyFeatured: e.target.checked })}
          className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
        />
        <span>Show only featured products</span>
      </label>
    </div>
  );
}

function FeatureHighlightsEditor({
  data,
  locked,
  onChange,
}: {
  data: FeatureHighlightsBlockData;
  locked: boolean;
  onChange: (next: FeatureHighlightsBlockData) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-slate-600">Section Heading</label>
          <input
            type="text"
            value={data.title}
            disabled={locked}
            onChange={(e) => onChange({ ...data, title: e.target.value })}
            className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          />
          <FieldStyleBar
            value={data.fieldStyles?.title}
            disabled={locked}
            onChange={(next) =>
              onChange({ ...data, fieldStyles: { ...data.fieldStyles, title: next } })
            }
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600">Icon Size</label>
          <select
            value={data.iconSize || "md"}
            disabled={locked}
            onChange={(e) =>
              onChange({ ...data, iconSize: e.target.value as "sm" | "md" | "lg" })
            }
            className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="sm">Small</option>
            <option value="md">Medium (Default)</option>
            <option value="lg">Large</option>
          </select>
        </div>
      </div>
      <div className="space-y-2">
        {data.items.map((item, i) => (
          <div
            key={i}
            className="grid gap-2 rounded-md border border-slate-200 bg-white p-2.5 sm:grid-cols-12"
          >
            <input
              type="text"
              value={item.title}
              disabled={locked}
              placeholder="Feature title"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, title: e.target.value } : it
                  ),
                })
              }
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs sm:col-span-4"
            />
            <input
              type="text"
              value={item.description || ""}
              disabled={locked}
              placeholder="Short description"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, description: e.target.value } : it
                  ),
                })
              }
              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs sm:col-span-5"
            />
            <div className="flex items-center gap-2 sm:col-span-2">
              {item.iconUrl && (
                <img
                  src={item.iconUrl}
                  alt={item.title || "Icon"}
                  className="h-8 w-8 shrink-0 rounded border border-slate-200 bg-white object-contain p-0.5"
                />
              )}
              <label className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50">
                <span>{item.iconUrl ? "Change Icon" : "Upload Icon"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={locked}
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const url = await compressAndUploadImage(file, "pages", "icon").catch((err) => {
                      alert(err instanceof Error ? err.message : "Invalid icon size.");
                      return "";
                    });
                    if (url) {
                      onChange({
                        ...data,
                        items: data.items.map((it, idx) =>
                          idx === i ? { ...it, iconUrl: url } : it
                        ),
                      });
                    }
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              disabled={locked}
              onClick={() =>
                onChange({ ...data, items: data.items.filter((_, idx) => idx !== i) })
              }
              className="flex cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={locked}
          onClick={() =>
            onChange({
              ...data,
              items: [
                ...data.items,
                { title: "New Highlight", description: "Benefit details", icon: "check" },
              ],
            })
          }
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
        >
          <Plus className="h-3 w-3" />
          Add Feature Highlight
        </button>
      </div>
    </div>
  );
}

function RichTextEditor({
  data,
  locked,
  onChange,
}: {
  data: RichTextBlockData;
  locked: boolean;
  onChange: (next: RichTextBlockData) => void;
}) {
  const titleRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  return (
    <div className="space-y-2.5">
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Heading</label>
        <input
          ref={titleRef}
          type="text"
          value={data.title}
          disabled={locked}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.title}
          disabled={locked}
          onBoldAction={() => {
            const el = titleRef.current;
            if (!el) return false;
            const nextText = applyInlineBoldToggle(
              data.title,
              el.selectionStart ?? 0,
              el.selectionEnd ?? 0
            );
            if (!nextText) return false;
            onChange({ ...data, title: nextText });
            return true;
          }}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, title: next } })
          }
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-600">Body Copy</label>
        <textarea
          ref={bodyRef}
          rows={4}
          value={data.body}
          disabled={locked}
          onChange={(e) => onChange({ ...data, body: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs"
        />
        <FieldStyleBar
          value={data.fieldStyles?.body}
          disabled={locked}
          onBoldAction={() => {
            const el = bodyRef.current;
            if (!el) return false;
            const nextText = applyInlineBoldToggle(
              data.body,
              el.selectionStart ?? 0,
              el.selectionEnd ?? 0
            );
            if (!nextText) return false;
            onChange({ ...data, body: nextText });
            return true;
          }}
          onChange={(next) =>
            onChange({ ...data, fieldStyles: { ...data.fieldStyles, body: next } })
          }
        />
      </div>
    </div>
  );
}

function FaqEditor({
  data,
  locked,
  onChange,
}: {
  data: FaqBlockData;
  locked: boolean;
  onChange: (next: FaqBlockData) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-[11px] font-medium text-slate-600">FAQ Heading</label>
        <input
          type="text"
          value={data.title}
          disabled={locked}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
        />
      </div>
      <div className="space-y-2">
        {data.items.map((item, i) => (
          <div
            key={i}
            className="space-y-2 rounded-md border border-slate-200 bg-white p-2.5"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={item.question}
                disabled={locked}
                placeholder="Question"
                onChange={(e) =>
                  onChange({
                    ...data,
                    items: data.items.map((it, idx) =>
                      idx === i ? { ...it, question: e.target.value } : it
                    ),
                  })
                }
                className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium"
              />
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  onChange({ ...data, items: data.items.filter((_, idx) => idx !== i) })
                }
                className="cursor-pointer rounded px-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              rows={2}
              value={item.answer}
              disabled={locked}
              placeholder="Answer"
              onChange={(e) =>
                onChange({
                  ...data,
                  items: data.items.map((it, idx) =>
                    idx === i ? { ...it, answer: e.target.value } : it
                  ),
                })
              }
              className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
            />
          </div>
        ))}
        <button
          type="button"
          disabled={locked}
          onClick={() =>
            onChange({
              ...data,
              items: [...data.items, { question: "New Question?", answer: "Answer details." }],
            })
          }
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
        >
          <Plus className="h-3 w-3" />
          Add FAQ Item
        </button>
      </div>
    </div>
  );
}
