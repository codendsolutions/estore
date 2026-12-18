import crypto from "crypto";
import { getDemoStore } from "@/lib/demo-store";
import {
  createSupabaseAdminClient,
  createSupabaseAnonVerifierClient,
  createSupabaseAuthVerifierClient,
  isServiceRoleConfigured,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { invalidateEdgeTenantCache, normalizeHost } from "@/lib/supabase/edge-tenant";
import { getTenantLockState } from "@/lib/tenant-lock";
import {
  calculateRewardRedemption,
  evaluatePromoCode,
  getRewardPointValue,
  resolveCourierRule,
} from "@/lib/checkout-pricing";
import { normalizeAdminPermissions } from "@/lib/rbac";
import { normalizeCustomDomainPair } from "@/lib/vercel-domains";
import {
  formatPhoneValue,
  getPhoneValidationError,
  normalizeDigitsForComparison,
  parsePhoneValue,
} from "@/lib/phone";
import { computeRoiSummary, slugify } from "@/lib/utils";
import { resolveVariantOfferPricing } from "@/lib/offer-utils";
import type {
  AdSpend,
  AdminPermission,
  AdminRole,
  Customer,
  CustomerAccount,
  CustomerAlertItem,
  CustomerPointsSummary,
  CustomerSavedAddress,
  Order,
  OrderItem,
  OrderStatus,
  PaginatedResult,
  PaymentMethod,
  Product,
  ProductCardStyle,
  PublicOrderTracking,
  RefundRequest,
  RefundStatus,
  RewardsConfig,
  RoiSummary,
  SocialLinkItem,
  SocialPlatform,
  StorePage,
  StoreUserAccount,
  SubscriptionPlan,
  SubscriptionStatus,
  SuperadminMetrics,
  Tenant,
  TenantThemeSettings,
  Testimonial,
} from "@/types/store";

function hasLiveSupabase(): boolean {
  return isSupabaseServerConfigured() && isServiceRoleConfigured();
}

function getClient() {
  return createSupabaseAdminClient();
}

export function normalizePagination(page?: number, limit?: number, defaultLimit = 12) {
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || defaultLimit));
  const safePage = Math.max(1, Number(page) || 1);
  const from = (safePage - 1) * safeLimit;
  const to = from + safeLimit - 1;
  return { page: safePage, limit: safeLimit, from, to };
}

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
}

// ============================================================================
// Tenant Resolution & Theme
// ============================================================================
const tenantByIdentifierCache = new Map<string, { value: Tenant | null; expiresAt: number }>();
const tenantByHostCache = new Map<string, { value: Tenant | null; expiresAt: number }>();
let defaultRootTenantCache: { value: Tenant | null; expiresAt: number } | null = null;
const roiAnalyticsCache = new Map<
  string,
  { value: { summary: RoiSummary; expenses: AdSpend[] }; expiresAt: number }
>();

export async function resolveTenantByIdentifier(identifier: string): Promise<Tenant | null> {
  const clean = identifier.trim();
  if (!clean) return null;

  const cacheKey = clean.toLowerCase();
  const cached = tenantByIdentifierCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let match: Tenant | null = null;
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    match =
      store.tenants.find(
        (t) => t.id === clean || t.slug.toLowerCase() === clean.toLowerCase()
      ) ?? null;
  } else {
    const supabase = getClient();
    const query = supabase.from("tenants").select("*");
    const { data } = isUuid(clean)
      ? await query.eq("id", clean).maybeSingle()
      : await query.eq("slug", clean.toLowerCase()).maybeSingle();
    match = (data as Tenant | null) ?? null;
  }

  if (match) {
    const expiry = Date.now() + SERVER_READ_CACHE_TTL_MS;
    tenantByIdentifierCache.set(match.id.toLowerCase(), { value: match, expiresAt: expiry });
    tenantByIdentifierCache.set(match.slug.toLowerCase(), { value: match, expiresAt: expiry });
  }
  return match;
}

export async function resolveDefaultRootTenant(): Promise<Tenant | null> {
  if (defaultRootTenantCache && defaultRootTenantCache.expiresAt > Date.now()) {
    return defaultRootTenantCache.value;
  }

  let result: Tenant | null = null;
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    result =
      store.tenants.find((t) => !t.is_suspended && t.slug !== "demo") ??
      store.tenants.find((t) => t.slug === "demo") ??
      store.tenants[0] ??
      null;
  } else {
    const supabase = getClient();
    const { data: brandTenant } = await supabase
      .from("tenants")
      .select("*")
      .eq("is_suspended", false)
      .neq("slug", "demo")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    result = brandTenant ? (brandTenant as Tenant) : await resolveTenantByIdentifier("demo");
  }

  if (result) {
    defaultRootTenantCache = {
      value: result,
      expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
    };
  }
  return result;
}

export async function resolveTenantByHost(rawHost: string | null): Promise<Tenant | null> {
  const host = normalizeHost(rawHost);
  if (!host) return null;

  const cached = tenantByHostCache.get(host);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const hostWithoutWww = host.startsWith("www.") ? host.slice(4) : host;
  const hostWithWww = host.startsWith("www.") ? host : `www.${host}`;

  let result: Tenant | null = null;
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const match = store.tenants.find(
      (t) =>
        t.custom_domain?.toLowerCase() === host ||
        t.custom_domain?.toLowerCase() === hostWithWww ||
        t.root_domain?.toLowerCase() === hostWithoutWww ||
        t.root_domain?.toLowerCase() === host ||
        t.subdomain?.toLowerCase() === host ||
        host.startsWith(`${t.slug.toLowerCase()}.`)
    );
    result = match ?? null;
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("tenants")
      .select("*")
      .or(
        `custom_domain.eq.${host},custom_domain.eq.${hostWithWww},root_domain.eq.${hostWithoutWww},root_domain.eq.${host},subdomain.eq.${host}`
      )
      .limit(1)
      .maybeSingle();

    if (data) {
      result = data as Tenant;
    } else {
      const subSlug = host.split(".")[0];
      if (subSlug && subSlug !== "www" && subSlug !== "localhost") {
        const { data: bySlug } = await supabase
          .from("tenants")
          .select("*")
          .eq("slug", subSlug)
          .maybeSingle();
        result = (bySlug as Tenant | null) ?? null;
      }
    }
  }

  if (result) {
    const expiry = Date.now() + SERVER_READ_CACHE_TTL_MS;
    tenantByHostCache.set(host, { value: result, expiresAt: expiry });
    tenantByIdentifierCache.set(result.id.toLowerCase(), { value: result, expiresAt: expiry });
    tenantByIdentifierCache.set(result.slug.toLowerCase(), { value: result, expiresAt: expiry });
  }
  return result;
}

const TESTIMONIALS_PAGE_SLUG = "system-testimonials";
const SYSTEM_SOCIAL_LINKS_SLUG = "system-social-links";
const SYSTEM_PRODUCT_META_SLUG = "system-product-meta";
const SYSTEM_REWARDS_CONFIG_SLUG = "system-rewards-config";
const SYSTEM_STOREFRONT_PREFS_SLUG = "system-storefront-prefs";
const SYSTEM_CUSTOMER_META_SLUG = "system-customer-meta";
const SYSTEM_REFUND_REQUESTS_SLUG = "system-refund-requests";
const SYSTEM_HIDDEN_SLUGS = new Set([
  TESTIMONIALS_PAGE_SLUG,
  SYSTEM_SOCIAL_LINKS_SLUG,
  SYSTEM_PRODUCT_META_SLUG,
  SYSTEM_REWARDS_CONFIG_SLUG,
  SYSTEM_STOREFRONT_PREFS_SLUG,
  SYSTEM_CUSTOMER_META_SLUG,
  SYSTEM_REFUND_REQUESTS_SLUG,
]);

export const DEFAULT_REWARDS_CONFIG: RewardsConfig = {
  is_active: true,
  points_per_100: 1,
  welcome_bonus: 50,
  point_value: 2,
  policies: [
    {
      id: "pol-earn",
      title: "Earn Points on Every Order",
      description: "Earn loyalty points automatically on every completed order.",
      is_active: true,
    },
    {
      id: "pol-redeem",
      title: "Instant Checkout Redemption",
      description: "Redeem available points directly at checkout for instant discounts.",
      is_active: true,
    },
  ],
  tiers: [
    {
      tier: "Silver",
      min_orders: 1,
      points_multiplier: 1,
      perk: "Standard points earning & member alerts",
    },
    {
      tier: "Gold",
      min_orders: 5,
      points_multiplier: 1.5,
      perk: "1.5x points multiplier & priority order support",
    },
    {
      tier: "Platinum",
      min_orders: 12,
      points_multiplier: 2,
      perk: "2x points multiplier & VIP early access",
    },
  ],
};

const SERVER_READ_CACHE_TTL_MS = 300_000;
const themeCache = new Map<string, { value: TenantThemeSettings | null; expiresAt: number }>();
const pagesCache = new Map<string, { value: StorePage[]; expiresAt: number }>();
const systemJsonPageCache = new Map<string, { value: unknown; expiresAt: number }>();
const navPagesCache = new Map<
  string,
  { value: { slug: string; title: string }[]; expiresAt: number }
>();
const testimonialsCache = new Map<string, { value: Testimonial[]; expiresAt: number }>();
const categoriesCache = new Map<string, { value: string[]; expiresAt: number }>();
const productMetaCache = new Map<
  string,
  { value: Record<string, ProductMetaEntry>; expiresAt: number }
>();

interface ProductMetaEntry {
  short_description?: string;
  long_description?: string;
  before_after_image_url?: string | null;
  images?: string[];
  tags?: string[];
}

const productBySlugCache = new Map<string, { value: Product | null; expiresAt: number }>();

export function invalidateTenantReadCaches(tenantId: string) {
  themeCache.delete(tenantId);
  pagesCache.delete(tenantId);
  navPagesCache.delete(tenantId);
  testimonialsCache.delete(tenantId);
  categoriesCache.delete(tenantId);
  productMetaCache.delete(tenantId);
  roiAnalyticsCache.delete(tenantId);
  tenantByIdentifierCache.clear();
  tenantByHostCache.clear();
  defaultRootTenantCache = null;
  for (const key of productBySlugCache.keys()) {
    if (key.startsWith(`${tenantId}:`)) {
      productBySlugCache.delete(key);
    }
  }
  for (const key of systemJsonPageCache.keys()) {
    if (key.startsWith(`${tenantId}:`)) {
      systemJsonPageCache.delete(key);
    }
  }
}

const VALID_SOCIAL_PLATFORMS = new Set<SocialPlatform>([
  "facebook",
  "instagram",
  "twitter",
  "youtube",
  "tiktok",
  "linkedin",
  "pinterest",
  "snapchat",
  "threads",
  "whatsapp",
  "website",
]);

function normalizeSocialLinksList(raw: unknown): SocialLinkItem[] {
  if (!Array.isArray(raw)) return [];
  const out: SocialLinkItem[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const rawUrl = typeof rec.url === "string" ? rec.url.trim() : "";
    if (!rawUrl) continue;
    const rawPlatform = typeof rec.platform === "string" ? rec.platform.trim().toLowerCase() : "website";
    const platform: SocialPlatform = VALID_SOCIAL_PLATFORMS.has(rawPlatform as SocialPlatform)
      ? (rawPlatform as SocialPlatform)
      : "website";
    const normalizedUrl = /^(https?:\/\/|mailto:|tel:)/i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    out.push({
      id: typeof rec.id === "string" && rec.id.trim() ? rec.id : `social-${i}-${Date.now()}`,
      platform,
      url: normalizedUrl,
    });
  }
  return out;
}

async function readSystemJsonPage<T>(tenantId: string, slug: string): Promise<T | null> {
  if (!hasLiveSupabase()) {
    const record = getDemoStore().pages.find((p) => p.tenant_id === tenantId && p.slug === slug);
    return (record?.blocks as unknown as T) ?? null;
  }
  const cacheKey = `${tenantId}:${slug}`;
  const cached = systemJsonPageCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return (cached.value as T | null) ?? null;
  }

  const supabase = getClient();
  const { data: tp } = await supabase
    .from("tenant_pages")
    .select("blocks")
    .eq("tenant_id", tenantId)
    .eq("slug", slug)
    .maybeSingle();
  if (tp?.blocks !== undefined) {
    systemJsonPageCache.set(cacheKey, {
      value: tp.blocks,
      expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
    });
    return tp.blocks as unknown as T;
  }

  const { data: legacy } = await supabase
    .from("pages")
    .select("blocks")
    .eq("tenant_id", tenantId)
    .eq("slug", slug)
    .maybeSingle();
  const resolved = (legacy?.blocks as unknown as T) ?? null;
  systemJsonPageCache.set(cacheKey, {
    value: resolved,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return resolved;
}

async function writeSystemJsonPage(
  tenantId: string,
  slug: string,
  title: string,
  blocksPayload: unknown
): Promise<void> {
  const now = new Date().toISOString();
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const idx = store.pages.findIndex((p) => p.tenant_id === tenantId && p.slug === slug);
    const record: StorePage = {
      id: idx >= 0 ? store.pages[idx].id : crypto.randomUUID(),
      tenant_id: tenantId,
      slug,
      title,
      is_published: false,
      seo_title: null,
      seo_description: null,
      blocks: blocksPayload as StorePage["blocks"],
      created_at: idx >= 0 ? store.pages[idx].created_at : now,
      updated_at: now,
    };
    if (idx >= 0) store.pages[idx] = record;
    else store.pages.push(record);
    return;
  }

  const supabase = getClient();
  const payload = {
    tenant_id: tenantId,
    slug,
    title,
    is_published: false,
    seo_title: null,
    seo_description: null,
    blocks: blocksPayload,
    updated_at: now,
  };
  const { error } = await supabase
    .from("tenant_pages")
    .upsert(payload, { onConflict: "tenant_id,slug" });
  if (error) {
    await supabase.from("pages").upsert(payload, { onConflict: "tenant_id,slug" });
  }
  systemJsonPageCache.set(`${tenantId}:${slug}`, {
    value: blocksPayload,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
}

async function getTenantProductMetaMap(
  tenantId: string
): Promise<Record<string, ProductMetaEntry>> {
  const cached = productMetaCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const raw = await readSystemJsonPage<unknown>(tenantId, SYSTEM_PRODUCT_META_SLUG);
  const map: Record<string, ProductMetaEntry> =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, ProductMetaEntry>)
      : {};
  productMetaCache.set(tenantId, {
    value: map,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return map;
}

function mergeProductWithMeta(
  product: Product,
  metaMap: Record<string, ProductMetaEntry>,
  includeFullDetails = true
): Product {
  const meta = metaMap[product.id];
  const shortDesc =
    (meta?.short_description !== undefined
      ? meta.short_description
      : typeof product.short_description === "string"
        ? product.short_description.trim()
        : "") ||
    product.description ||
    "";
  const images =
    meta?.images !== undefined
      ? meta.images
      : Array.isArray(product.images)
        ? product.images
        : [];
  const tags =
    meta?.tags !== undefined
      ? meta.tags
      : Array.isArray(product.tags)
        ? product.tags
        : [];

  if (!includeFullDetails) {
    return {
      ...product,
      short_description: shortDesc,
      long_description: undefined,
      before_after_image_url: null,
      images,
      tags,
    };
  }

  const longDesc =
    (meta?.long_description !== undefined
      ? meta.long_description
      : typeof product.long_description === "string"
        ? product.long_description.trim()
        : "") || "";
  const beforeAfter =
    meta?.before_after_image_url !== undefined
      ? meta.before_after_image_url
      : (product.before_after_image_url ?? null);

  return {
    ...product,
    short_description: shortDesc,
    long_description: longDesc,
    before_after_image_url: beforeAfter,
    images,
    tags,
  };
}

export async function getTenantThemeSettings(tenantId: string): Promise<TenantThemeSettings | null> {
  const cached = themeCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let baseTheme: TenantThemeSettings | null = null;
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    baseTheme = store.themeSettings.find((s) => s.tenant_id === tenantId) ?? null;
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("tenant_theme_settings")
      .select("*")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    baseTheme = (data as TenantThemeSettings | null) ?? null;
  }

  if (baseTheme) {
    let resolvedSocials = normalizeSocialLinksList(baseTheme.social_links);
    if (resolvedSocials.length === 0) {
      const storedSocials = await readSystemJsonPage<unknown>(tenantId, SYSTEM_SOCIAL_LINKS_SLUG);
      resolvedSocials = normalizeSocialLinksList(storedSocials);
    }
    const [storedPrefs, storedRewards] = await Promise.all([
      readSystemJsonPage<{ product_card_style?: ProductCardStyle }>(
        tenantId,
        SYSTEM_STOREFRONT_PREFS_SLUG
      ),
      readSystemJsonPage<RewardsConfig>(tenantId, SYSTEM_REWARDS_CONFIG_SLUG),
    ]);
    baseTheme = {
      ...baseTheme,
      ...(resolvedSocials.length > 0 ? { social_links: resolvedSocials } : {}),
      product_card_style: storedPrefs?.product_card_style || baseTheme.product_card_style || "classic",
      rewards_config: storedRewards
        ? { ...DEFAULT_REWARDS_CONFIG, ...storedRewards }
        : DEFAULT_REWARDS_CONFIG,
    };
  }

  themeCache.set(tenantId, {
    value: baseTheme,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return baseTheme;
}

export async function updateTenantAndTheme(
  tenantId: string,
  updates: Partial<
    Pick<
      Tenant,
      | "name"
      | "tagline"
      | "logo_url"
      | "theme_color"
      | "accent_color"
      | "currency"
      | "support_email"
      | "support_phone"
      | "address"
      | "seo_title"
      | "seo_description"
    >
  > &
    Partial<
      Pick<
        TenantThemeSettings,
        | "announcement_bar"
        | "header_style"
        | "footer_text"
        | "background_color"
        | "font_family"
        | "whatsapp_number"
        | "twitter_url"
        | "instagram_url"
        | "facebook_url"
        | "social_links"
        | "shipping_rules"
        | "promo_codes"
        | "product_card_style"
      >
    >
): Promise<Tenant> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const now = new Date().toISOString();

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const target = store.tenants.find((t) => t.id === tenantId);
    if (!target) throw new Error("Tenant not found.");
    Object.assign(target, {
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.tagline !== undefined ? { tagline: updates.tagline } : {}),
      ...(updates.logo_url !== undefined ? { logo_url: updates.logo_url } : {}),
      ...(updates.theme_color !== undefined ? { theme_color: updates.theme_color } : {}),
      ...(updates.accent_color !== undefined ? { accent_color: updates.accent_color } : {}),
      ...(updates.currency !== undefined ? { currency: updates.currency } : {}),
      ...(updates.support_email !== undefined ? { support_email: updates.support_email } : {}),
      ...(updates.support_phone !== undefined ? { support_phone: updates.support_phone } : {}),
      ...(updates.address !== undefined ? { address: updates.address } : {}),
      ...(updates.seo_title !== undefined ? { seo_title: updates.seo_title } : {}),
      ...(updates.seo_description !== undefined ? { seo_description: updates.seo_description } : {}),
      updated_at: now,
    });
    const theme = store.themeSettings.find((s) => s.tenant_id === tenantId);
    if (theme) {
      Object.assign(theme, {
        ...(updates.theme_color !== undefined ? { theme_color: updates.theme_color } : {}),
        ...(updates.accent_color !== undefined ? { accent_color: updates.accent_color } : {}),
        ...(updates.logo_url !== undefined ? { logo_url: updates.logo_url } : {}),
        ...(updates.announcement_bar !== undefined
          ? { announcement_bar: updates.announcement_bar }
          : {}),
        ...(updates.header_style !== undefined ? { header_style: updates.header_style } : {}),
        ...(updates.footer_text !== undefined ? { footer_text: updates.footer_text } : {}),
        ...(updates.background_color !== undefined
          ? { background_color: updates.background_color }
          : {}),
        ...(updates.font_family !== undefined ? { font_family: updates.font_family } : {}),
        ...(updates.whatsapp_number !== undefined
          ? { whatsapp_number: updates.whatsapp_number?.trim() || null }
          : {}),
        ...(updates.twitter_url !== undefined
          ? { twitter_url: updates.twitter_url?.trim() || null }
          : {}),
        ...(updates.instagram_url !== undefined
          ? { instagram_url: updates.instagram_url?.trim() || null }
          : {}),
        ...(updates.facebook_url !== undefined
          ? { facebook_url: updates.facebook_url?.trim() || null }
          : {}),
        ...(updates.social_links !== undefined
          ? { social_links: normalizeSocialLinksList(updates.social_links) }
          : {}),
        ...(updates.shipping_rules !== undefined
          ? { shipping_rules: updates.shipping_rules }
          : {}),
        ...(updates.promo_codes !== undefined ? { promo_codes: updates.promo_codes } : {}),
        ...(updates.product_card_style !== undefined
          ? { product_card_style: updates.product_card_style }
          : {}),
        updated_at: now,
      });
    }
    if (updates.product_card_style !== undefined) {
      await writeSystemJsonPage(tenantId, SYSTEM_STOREFRONT_PREFS_SLUG, "Storefront Preferences", {
        product_card_style: updates.product_card_style,
      });
    }
    invalidateTenantReadCaches(tenantId);
    return target;
  }

  const normalizedSocials =
    updates.social_links !== undefined ? normalizeSocialLinksList(updates.social_links) : undefined;
  const legacySynced = normalizedSocials
    ? {
        twitter_url: normalizedSocials.find((s) => s.platform === "twitter")?.url || null,
        instagram_url: normalizedSocials.find((s) => s.platform === "instagram")?.url || null,
        facebook_url: normalizedSocials.find((s) => s.platform === "facebook")?.url || null,
      }
    : {};

  const supabase = getClient();
  const tenantPayload: Record<string, unknown> = { updated_at: now };
  for (const key of [
    "name",
    "tagline",
    "logo_url",
    "theme_color",
    "accent_color",
    "currency",
    "support_email",
    "support_phone",
    "address",
    "seo_title",
    "seo_description",
  ] as const) {
    if (updates[key] !== undefined) tenantPayload[key] = updates[key];
  }

  const { data: updatedTenant, error } = await supabase
    .from("tenants")
    .update(tenantPayload)
    .eq("id", tenantId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  const themePayload: Record<string, unknown> = {
    tenant_id: tenantId,
    updated_at: now,
    ...legacySynced,
  };
  for (const key of [
    "theme_color",
    "accent_color",
    "logo_url",
    "announcement_bar",
    "header_style",
    "footer_text",
    "background_color",
    "font_family",
    "whatsapp_number",
    "twitter_url",
    "instagram_url",
    "facebook_url",
    "shipping_rules",
    "promo_codes",
  ] as const) {
    if (updates[key] !== undefined) themePayload[key] = updates[key];
  }
  if (normalizedSocials !== undefined) {
    const withSocials = { ...themePayload, social_links: normalizedSocials };
    const { error: themeErr } = await supabase
      .from("tenant_theme_settings")
      .upsert(withSocials, { onConflict: "tenant_id" });
    if (themeErr) {
      await supabase.from("tenant_theme_settings").upsert(themePayload, { onConflict: "tenant_id" });
    }
    await writeSystemJsonPage(tenantId, SYSTEM_SOCIAL_LINKS_SLUG, "Social Links Config", normalizedSocials);
  } else {
    await supabase.from("tenant_theme_settings").upsert(themePayload, { onConflict: "tenant_id" });
  }

  if (updates.product_card_style !== undefined) {
    await writeSystemJsonPage(tenantId, SYSTEM_STOREFRONT_PREFS_SLUG, "Storefront Preferences", {
      product_card_style: updates.product_card_style,
    });
  }

  invalidateTenantReadCaches(tenantId);
  return updatedTenant as Tenant;
}

// ============================================================================
// Storefront & Admin Products (Server-Side Pagination)
// ============================================================================
export interface ProductQueryOptions {
  tenantId: string;
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  onlyActive?: boolean;
  onlyFeatured?: boolean;
  statusFilter?: "all" | "active" | "inactive" | "low_stock";
  sort?: "newest" | "price_asc" | "price_desc" | "title_asc";
  includeFullDetails?: boolean;
}

export async function getPaginatedProducts(
  opts: ProductQueryOptions
): Promise<PaginatedResult<Product>> {
  const { page, limit, from, to } = normalizePagination(opts.page, opts.limit, 12);
  const q = opts.q?.trim().toLowerCase() || "";
  const category = opts.category?.trim() || "";

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    let list = store.products.filter((p) => p.tenant_id === opts.tenantId);

    if (opts.onlyActive) {
      list = list.filter((p) => p.is_active);
    }
    if (opts.onlyFeatured) {
      list = list.filter((p) => p.is_featured);
    }
    if (opts.statusFilter === "active") list = list.filter((p) => p.is_active);
    if (opts.statusFilter === "inactive") list = list.filter((p) => !p.is_active);
    if (opts.statusFilter === "low_stock") list = list.filter((p) => p.stock <= 10);

    if (category && category.toLowerCase() !== "all") {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    list = [...list].sort((a, b) => {
      if (opts.sort === "price_asc") return a.price - b.price;
      if (opts.sort === "price_desc") return b.price - a.price;
      if (opts.sort === "title_asc") return a.title.localeCompare(b.title);
      return b.created_at.localeCompare(a.created_at);
    });

    const includeFullDetails = opts.includeFullDetails !== false;
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const sliced = list.slice(start, start + limit);
    return {
      items: includeFullDetails
        ? sliced
        : sliced.map((p) => ({
            ...p,
            long_description: undefined,
            before_after_image_url: null,
          })),
      total,
      page: safePage,
      limit,
      totalPages,
    };
  }

  const supabase = getClient();
  let query = supabase
    .from("products")
    .select("*", { count: "exact" })
    .eq("tenant_id", opts.tenantId);

  if (opts.onlyActive) query = query.eq("is_active", true);
  if (opts.onlyFeatured) query = query.eq("is_featured", true);
  if (opts.statusFilter === "active") query = query.eq("is_active", true);
  if (opts.statusFilter === "inactive") query = query.eq("is_active", false);
  if (opts.statusFilter === "low_stock") query = query.lte("stock", 10);

  if (category && category.toLowerCase() !== "all") {
    query = query.ilike("category", category);
  }
  if (q) {
    query = query.or(`title.ilike.%${q}%,sku.ilike.%${q}%,category.ilike.%${q}%`);
  }

  if (opts.sort === "price_asc") query = query.order("price", { ascending: true });
  else if (opts.sort === "price_desc") query = query.order("price", { ascending: false });
  else if (opts.sort === "title_asc") query = query.order("title", { ascending: true });
  else query = query.order("created_at", { ascending: false });

  const includeFullDetails = opts.includeFullDetails !== false;
  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const metaMap = await getTenantProductMetaMap(opts.tenantId);
  const enrichedItems = ((data as Product[]) ?? []).map((p) =>
    mergeProductWithMeta(p, metaMap, includeFullDetails)
  );

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items: enrichedItems,
    total,
    page,
    limit,
    totalPages,
  };
}

export async function getProductCategories(tenantId: string): Promise<string[]> {
  const cached = categoriesCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  let result: string[] = [];
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    result = Array.from(
      new Set(
        store.products
          .filter((p) => p.tenant_id === tenantId && p.is_active)
          .map((p) => p.category)
      )
    ).sort();
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("products")
      .select("category")
      .eq("tenant_id", tenantId)
      .eq("is_active", true);

    result = Array.from(
      new Set(((data as { category: string }[]) ?? []).map((r) => r.category))
    ).sort();
  }

  categoriesCache.set(tenantId, {
    value: result,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return result;
}

export async function getProductBySlug(tenantId: string, slug: string): Promise<Product | null> {
  const cacheKey = `${tenantId}:${slug.toLowerCase()}`;
  const cached = productBySlugCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let result: Product | null = null;
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    result =
      store.products.find(
        (p) => p.tenant_id === tenantId && p.slug.toLowerCase() === slug.toLowerCase()
      ) ?? null;
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("slug", slug)
      .maybeSingle();
    if (data) {
      const metaMap = await getTenantProductMetaMap(tenantId);
      result = mergeProductWithMeta(data as Product, metaMap, true);
    }
  }

  productBySlugCache.set(cacheKey, {
    value: result,
    expiresAt: Date.now() + 15_000,
  });
  return result;
}

export async function createTenantProduct(
  tenantId: string,
  payload: Partial<Product> & { title: string; price: number }
): Promise<Product> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const now = new Date().toISOString();
  const slug = payload.slug ? slugify(payload.slug) : `${slugify(payload.title)}-${Date.now().toString().slice(-4)}`;
  const shortDesc = payload.short_description?.trim() ?? payload.description?.trim() ?? "";
  const longDesc = payload.long_description?.trim() ?? "";
  const beforeAfterUrl = payload.before_after_image_url?.trim() || null;
  const combinedDesc = shortDesc || longDesc || "";

  const record: Product = {
    id: crypto.randomUUID(),
    tenant_id: tenantId,
    title: payload.title.trim(),
    slug,
    sku: payload.sku?.trim() || `SKU-${Date.now().toString().slice(-6)}`,
    category: payload.category?.trim() || "Skincare",
    description: combinedDesc,
    short_description: shortDesc,
    long_description: longDesc,
    before_after_image_url: beforeAfterUrl,
    price: Number(payload.price) || 0,
    compare_at_price: payload.compare_at_price ? Number(payload.compare_at_price) : null,
    cost_price: Number(payload.cost_price) || 0,
    stock: Math.max(0, Number(payload.stock) || 0),
    image_url: payload.image_url?.trim() || "/images/cosmetics-collection.jpg",
    images: Array.isArray(payload.images) ? payload.images : [],
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    variants: Array.isArray(payload.variants) ? payload.variants : [],
    is_active: payload.is_active ?? true,
    is_featured: payload.is_featured ?? false,
    seo_title: payload.seo_title?.trim() || payload.title.trim(),
    seo_description: payload.seo_description?.trim() || combinedDesc,
    created_at: now,
    updated_at: now,
  };

  if (!hasLiveSupabase()) {
    getDemoStore().products.unshift(record);
    invalidateTenantReadCaches(tenantId);
    return record;
  }

  const supabase = getClient();
  let savedRow: Product;
  const { data, error } = await supabase.from("products").insert(record).select("*").single();
  if (error) {
    const {
      images: _i,
      tags: _t,
      short_description: _sd,
      long_description: _ld,
      before_after_image_url: _ba,
      ...baseRecord
    } = record;
    void _i;
    void _t;
    void _sd;
    void _ld;
    void _ba;
    const retry = await supabase.from("products").insert(baseRecord).select("*").single();
    if (retry.error) throw new Error(retry.error.message);
    savedRow = {
      ...(retry.data as Product),
      images: record.images,
      tags: record.tags,
      short_description: shortDesc,
      long_description: longDesc,
      before_after_image_url: beforeAfterUrl,
    };
  } else {
    savedRow = data as Product;
  }

  const metaMap = await getTenantProductMetaMap(tenantId);
  metaMap[savedRow.id] = {
    short_description: shortDesc,
    long_description: longDesc,
    before_after_image_url: beforeAfterUrl,
    images: record.images,
    tags: record.tags,
  };
  await writeSystemJsonPage(tenantId, SYSTEM_PRODUCT_META_SLUG, "Product Metadata", metaMap);
  invalidateTenantReadCaches(tenantId);
  return savedRow;
}

export async function updateTenantProduct(
  tenantId: string,
  productId: string,
  updates: Partial<Product>
): Promise<Product> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const now = new Date().toISOString();
  const nextShortDesc =
    updates.short_description !== undefined
      ? updates.short_description.trim()
      : updates.description !== undefined
        ? updates.description.trim()
        : undefined;
  const nextLongDesc =
    updates.long_description !== undefined ? updates.long_description.trim() : undefined;
  const nextBeforeAfter =
    updates.before_after_image_url !== undefined
      ? updates.before_after_image_url?.trim() || null
      : undefined;

  const normalizedUpdates: Partial<Product> = {
    ...updates,
    ...(nextShortDesc !== undefined
      ? { short_description: nextShortDesc, description: nextShortDesc || updates.description || "" }
      : {}),
    ...(nextLongDesc !== undefined ? { long_description: nextLongDesc } : {}),
    ...(nextBeforeAfter !== undefined ? { before_after_image_url: nextBeforeAfter } : {}),
  };

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const idx = store.products.findIndex((p) => p.id === productId && p.tenant_id === tenantId);
    if (idx === -1) throw new Error("Product not found.");
    const updated = {
      ...store.products[idx],
      ...normalizedUpdates,
      tenant_id: tenantId,
      updated_at: now,
    };
    store.products[idx] = updated;
    invalidateTenantReadCaches(tenantId);
    return updated;
  }

  const supabase = getClient();
  let savedRow: Product;
  const { data, error } = await supabase
    .from("products")
    .update({ ...normalizedUpdates, updated_at: now })
    .eq("id", productId)
    .eq("tenant_id", tenantId)
    .select("*")
    .single();
  if (error) {
    const {
      short_description: _sd,
      long_description: _ld,
      before_after_image_url: _ba,
      ...coreWithArrays
    } = normalizedUpdates;
    void _sd;
    void _ld;
    void _ba;

    let fallbackData: Product | null = null;
    const retryArrays = await supabase
      .from("products")
      .update({ ...coreWithArrays, updated_at: now })
      .eq("id", productId)
      .eq("tenant_id", tenantId)
      .select("*")
      .single();

    if (!retryArrays.error && retryArrays.data) {
      fallbackData = retryArrays.data as Product;
    } else {
      const { images: _i, tags: _t, ...baseUpdates } = coreWithArrays;
      void _i;
      void _t;
      const retryBase = await supabase
        .from("products")
        .update({ ...baseUpdates, updated_at: now })
        .eq("id", productId)
        .eq("tenant_id", tenantId)
        .select("*")
        .single();
      if (retryBase.error) throw new Error(retryBase.error.message);
      fallbackData = retryBase.data as Product;
    }

    savedRow = {
      ...fallbackData,
      ...(normalizedUpdates.images !== undefined ? { images: normalizedUpdates.images } : {}),
      ...(normalizedUpdates.tags !== undefined ? { tags: normalizedUpdates.tags } : {}),
      ...(nextShortDesc !== undefined ? { short_description: nextShortDesc } : {}),
      ...(nextLongDesc !== undefined ? { long_description: nextLongDesc } : {}),
      ...(nextBeforeAfter !== undefined ? { before_after_image_url: nextBeforeAfter } : {}),
    };
  } else {
    savedRow = data as Product;
  }

  if (
    normalizedUpdates.images !== undefined ||
    normalizedUpdates.tags !== undefined ||
    nextShortDesc !== undefined ||
    nextLongDesc !== undefined ||
    nextBeforeAfter !== undefined
  ) {
    const metaMap = await getTenantProductMetaMap(tenantId);
    const prev = metaMap[productId] ?? {};
    metaMap[productId] = {
      ...prev,
      ...(nextShortDesc !== undefined ? { short_description: nextShortDesc } : {}),
      ...(nextLongDesc !== undefined ? { long_description: nextLongDesc } : {}),
      ...(nextBeforeAfter !== undefined ? { before_after_image_url: nextBeforeAfter } : {}),
      ...(normalizedUpdates.images !== undefined ? { images: normalizedUpdates.images } : {}),
      ...(normalizedUpdates.tags !== undefined ? { tags: normalizedUpdates.tags } : {}),
    };
    await writeSystemJsonPage(tenantId, SYSTEM_PRODUCT_META_SLUG, "Product Metadata", metaMap);
  }

  invalidateTenantReadCaches(tenantId);
  return savedRow;
}

export async function deleteTenantProduct(tenantId: string, productId: string): Promise<void> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    store.products = store.products.filter(
      (p) => !(p.id === productId && p.tenant_id === tenantId)
    );
    invalidateTenantReadCaches(tenantId);
    return;
  }

  const supabase = getClient();
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("tenant_id", tenantId);
  if (error) throw new Error(error.message);
  invalidateTenantReadCaches(tenantId);
}

// ============================================================================
// Pages (CMS Builder: tenant_pages with fallback to pages)
// ============================================================================
export async function getTenantPages(tenantId: string): Promise<StorePage[]> {
  const cached = pagesCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  let result: StorePage[] = [];
  if (!hasLiveSupabase()) {
    result = getDemoStore().pages.filter(
      (p) => p.tenant_id === tenantId && !SYSTEM_HIDDEN_SLUGS.has(p.slug)
    );
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("tenant_pages")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: true });

    if (data && data.length > 0) {
      result = (data as StorePage[]).filter((p) => !SYSTEM_HIDDEN_SLUGS.has(p.slug));
    } else {
      const { data: legacy } = await supabase
        .from("pages")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: true });
      result = ((legacy as StorePage[]) ?? []).filter((p) => !SYSTEM_HIDDEN_SLUGS.has(p.slug));
    }
  }

  pagesCache.set(tenantId, {
    value: result,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return result;
}

export async function getTenantNavPages(
  tenantId: string
): Promise<{ slug: string; title: string }[]> {
  const cachedNav = navPagesCache.get(tenantId);
  if (cachedNav && cachedNav.expiresAt > Date.now()) return cachedNav.value;

  const cachedPages = pagesCache.get(tenantId);
  if (cachedPages && cachedPages.expiresAt > Date.now()) {
    const mapped = cachedPages.value
      .filter((p) => p.is_published !== false)
      .map((p) => ({ slug: p.slug, title: p.title }));
    navPagesCache.set(tenantId, {
      value: mapped,
      expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
    });
    return mapped;
  }

  let result: { slug: string; title: string }[] = [];
  if (!hasLiveSupabase()) {
    result = getDemoStore()
      .pages.filter(
        (p) =>
          p.tenant_id === tenantId &&
          !SYSTEM_HIDDEN_SLUGS.has(p.slug) &&
          p.is_published !== false
      )
      .map((p) => ({ slug: p.slug, title: p.title }));
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("tenant_pages")
      .select("slug, title, is_published")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: true });

    let rows = (data as { slug: string; title: string; is_published?: boolean }[] | null) ?? [];
    if (rows.length === 0) {
      const { data: legacy } = await supabase
        .from("pages")
        .select("slug, title, is_published")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: true });
      rows = (legacy as { slug: string; title: string; is_published?: boolean }[] | null) ?? [];
    }
    result = rows
      .filter((p) => !SYSTEM_HIDDEN_SLUGS.has(p.slug) && p.is_published !== false)
      .map((p) => ({ slug: p.slug, title: p.title }));
  }

  navPagesCache.set(tenantId, {
    value: result,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return result;
}

// ============================================================================
// Customer Testimonials (Admin-Curated, Displayed on Home Page)
// ============================================================================
function normalizeTestimonialsList(raw: unknown, tenantId: string): Testimonial[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      id: typeof item.id === "string" && item.id ? item.id : crypto.randomUUID(),
      tenant_id: tenantId,
      customer_id: typeof item.customer_id === "string" ? item.customer_id : null,
      customer_name: typeof item.customer_name === "string" ? item.customer_name.trim() : "",
      customer_location:
        typeof item.customer_location === "string" ? item.customer_location.trim() : "",
      product_title: typeof item.product_title === "string" ? item.product_title.trim() : "",
      rating: Math.min(5, Math.max(1, Number(item.rating || 5) || 5)),
      quote: typeof item.quote === "string" ? item.quote.trim() : "",
      is_published: item.is_published !== false,
      created_at:
        typeof item.created_at === "string" && item.created_at
          ? item.created_at
          : new Date().toISOString(),
    }))
    .filter((t) => Boolean(t.customer_name && t.quote));
}

export async function getTenantTestimonials(
  tenantId: string,
  options?: { onlyPublished?: boolean }
): Promise<Testimonial[]> {
  const cached = testimonialsCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) {
    return options?.onlyPublished ? cached.value.filter((t) => t.is_published) : cached.value;
  }

  let list: Testimonial[] = [];

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const record = store.pages.find(
      (p) => p.tenant_id === tenantId && p.slug === TESTIMONIALS_PAGE_SLUG
    );
    list = normalizeTestimonialsList(record?.blocks, tenantId);
  } else {
    const supabase = getClient();
    const { data: tp } = await supabase
      .from("tenant_pages")
      .select("blocks")
      .eq("tenant_id", tenantId)
      .eq("slug", TESTIMONIALS_PAGE_SLUG)
      .maybeSingle();

    if (tp?.blocks) {
      list = normalizeTestimonialsList(tp.blocks, tenantId);
    } else {
      const { data: legacy } = await supabase
        .from("pages")
        .select("blocks")
        .eq("tenant_id", tenantId)
        .eq("slug", TESTIMONIALS_PAGE_SLUG)
        .maybeSingle();
      list = normalizeTestimonialsList(legacy?.blocks, tenantId);
    }
  }

  const sorted = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
  testimonialsCache.set(tenantId, {
    value: sorted,
    expiresAt: Date.now() + SERVER_READ_CACHE_TTL_MS,
  });
  return options?.onlyPublished ? sorted.filter((t) => t.is_published) : sorted;
}

export async function saveTenantTestimonials(
  tenantId: string,
  items: Testimonial[]
): Promise<Testimonial[]> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const cleanList = normalizeTestimonialsList(items, tenantId);
  const now = new Date().toISOString();

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const idx = store.pages.findIndex(
      (p) => p.tenant_id === tenantId && p.slug === TESTIMONIALS_PAGE_SLUG
    );
    const record: StorePage = {
      id: idx >= 0 ? store.pages[idx].id : crypto.randomUUID(),
      tenant_id: tenantId,
      slug: TESTIMONIALS_PAGE_SLUG,
      title: "Customer Testimonials Config",
      is_published: false,
      seo_title: null,
      seo_description: null,
      blocks: cleanList as unknown as StorePage["blocks"],
      created_at: idx >= 0 ? store.pages[idx].created_at : now,
      updated_at: now,
    };
    if (idx >= 0) {
      store.pages[idx] = record;
    } else {
      store.pages.push(record);
    }
    invalidateTenantReadCaches(tenantId);
    return cleanList;
  }

  const supabase = getClient();
  const payload = {
    tenant_id: tenantId,
    slug: TESTIMONIALS_PAGE_SLUG,
    title: "Customer Testimonials Config",
    is_published: false,
    seo_title: null,
    seo_description: null,
    blocks: cleanList,
    updated_at: now,
  };

  const { error } = await supabase
    .from("tenant_pages")
    .upsert(payload, { onConflict: "tenant_id,slug" });
  if (error) {
    const legacyRes = await supabase
      .from("pages")
      .upsert(payload, { onConflict: "tenant_id,slug" });
    if (legacyRes.error) {
      throw new Error(legacyRes.error.message || error.message);
    }
  } else {
    await supabase.from("pages").upsert(payload, { onConflict: "tenant_id,slug" });
  }

  invalidateTenantReadCaches(tenantId);
  return cleanList;
}

export async function createTenantTestimonial(
  tenantId: string,
  input: {
    customer_id?: string | null;
    customer_name: string;
    customer_location?: string;
    product_title?: string;
    rating?: number;
    quote: string;
    is_published?: boolean;
  }
): Promise<{ testimonial: Testimonial; testimonials: Testimonial[] }> {
  const customerName = input.customer_name.trim();
  const quote = input.quote.trim();
  if (!customerName || !quote) {
    throw new Error("Customer name and testimonial text are required.");
  }

  const existing = await getTenantTestimonials(tenantId);
  const testimonial: Testimonial = {
    id: crypto.randomUUID(),
    tenant_id: tenantId,
    customer_id: input.customer_id?.trim() || null,
    customer_name: customerName,
    customer_location: input.customer_location?.trim() || "",
    product_title: input.product_title?.trim() || "",
    rating: Math.min(5, Math.max(1, Number(input.rating || 5) || 5)),
    quote,
    is_published: input.is_published !== false,
    created_at: new Date().toISOString(),
  };

  const updated = await saveTenantTestimonials(tenantId, [testimonial, ...existing]);
  return { testimonial, testimonials: updated };
}

export async function updateTenantTestimonial(
  tenantId: string,
  testimonialId: string,
  patch: Partial<
    Pick<
      Testimonial,
      | "customer_id"
      | "customer_name"
      | "customer_location"
      | "product_title"
      | "rating"
      | "quote"
      | "is_published"
    >
  >
): Promise<{ testimonial: Testimonial; testimonials: Testimonial[] }> {
  const existing = await getTenantTestimonials(tenantId);
  const target = existing.find((t) => t.id === testimonialId);
  if (!target) {
    throw new Error("Testimonial not found.");
  }

  const nextItem: Testimonial = {
    ...target,
    ...(patch.customer_id !== undefined ? { customer_id: patch.customer_id || null } : {}),
    ...(patch.customer_name !== undefined
      ? { customer_name: patch.customer_name.trim() || target.customer_name }
      : {}),
    ...(patch.customer_location !== undefined
      ? { customer_location: patch.customer_location.trim() }
      : {}),
    ...(patch.product_title !== undefined ? { product_title: patch.product_title.trim() } : {}),
    ...(patch.rating !== undefined
      ? { rating: Math.min(5, Math.max(1, Number(patch.rating) || 5)) }
      : {}),
    ...(patch.quote !== undefined ? { quote: patch.quote.trim() || target.quote } : {}),
    ...(patch.is_published !== undefined ? { is_published: Boolean(patch.is_published) } : {}),
  };

  const updated = await saveTenantTestimonials(
    tenantId,
    existing.map((t) => (t.id === testimonialId ? nextItem : t))
  );
  return { testimonial: nextItem, testimonials: updated };
}

export async function deleteTenantTestimonial(
  tenantId: string,
  testimonialId: string
): Promise<Testimonial[]> {
  const existing = await getTenantTestimonials(tenantId);
  return saveTenantTestimonials(
    tenantId,
    existing.filter((t) => t.id !== testimonialId)
  );
}

export async function getTenantPageBySlug(
  tenantId: string,
  slug: string
): Promise<StorePage | null> {
  const pages = await getTenantPages(tenantId);
  return pages.find((p) => p.slug.toLowerCase() === slug.toLowerCase()) ?? null;
}

export async function upsertTenantPage(
  tenantId: string,
  page: Partial<StorePage> & { slug: string; title: string }
): Promise<StorePage> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const now = new Date().toISOString();
  const cleanSlug = slugify(page.slug) || "home";

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const existingIdx = store.pages.findIndex(
      (p) => p.tenant_id === tenantId && p.slug === cleanSlug
    );
    if (existingIdx >= 0) {
      const updated = {
        ...store.pages[existingIdx],
        ...page,
        slug: cleanSlug,
        updated_at: now,
      };
      store.pages[existingIdx] = updated;
      return updated;
    }
    const created: StorePage = {
      id: crypto.randomUUID(),
      tenant_id: tenantId,
      slug: cleanSlug,
      title: page.title,
      is_published: page.is_published ?? true,
      seo_title: page.seo_title ?? page.title,
      seo_description: page.seo_description ?? "",
      blocks: page.blocks ?? [],
      created_at: now,
      updated_at: now,
    };
    store.pages.push(created);
    return created;
  }

  const supabase = getClient();
  const payload = {
    tenant_id: tenantId,
    slug: cleanSlug,
    title: page.title,
    is_published: page.is_published ?? true,
    seo_title: page.seo_title ?? page.title,
    seo_description: page.seo_description ?? "",
    blocks: page.blocks ?? [],
    updated_at: now,
  };

  const { data, error } = await supabase
    .from("tenant_pages")
    .upsert(payload, { onConflict: "tenant_id,slug" })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  // Keep legacy pages table synced if present
  await supabase.from("pages").upsert(payload, { onConflict: "tenant_id,slug" });
  invalidateTenantReadCaches(tenantId);

  return data as StorePage;
}

// ============================================================================
// Orders & Checkout (Server-Side Pagination + Subscription Lock + Stock)
// ============================================================================
export interface OrderQueryOptions {
  tenantId: string;
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
}

export async function getPaginatedOrders(opts: OrderQueryOptions): Promise<PaginatedResult<Order>> {
  const { page, limit, from, to } = normalizePagination(opts.page, opts.limit, 10);
  const q = opts.q?.trim().toLowerCase() || "";
  const status = opts.status?.trim() || "";

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    let list = store.orders.filter((o) => o.tenant_id === opts.tenantId);

    if (status && status.toLowerCase() !== "all") {
      list = list.filter((o) => o.status.toLowerCase() === status.toLowerCase());
    }
    if (q) {
      list = list.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.customer_email.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q)
      );
    }

    list = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    return {
      items: list.slice(start, start + limit),
      total,
      page: safePage,
      limit,
      totalPages,
    };
  }

  const supabase = getClient();
  let query = supabase
    .from("orders")
    .select("*, items:order_items(*)", { count: "exact" })
    .eq("tenant_id", opts.tenantId);

  if (status && status.toLowerCase() !== "all") {
    query = query.eq("status", status);
  }
  if (q) {
    query = query.or(
      `order_number.ilike.%${q}%,customer_name.ilike.%${q}%,customer_email.ilike.%${q}%,city.ilike.%${q}%`
    );
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data as Order[]) ?? [],
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function updateTenantOrderStatus(
  tenantId: string,
  orderId: string,
  updates:
    | OrderStatus
    | {
        status?: OrderStatus;
        tracking_number?: string | null;
        tracking_enabled?: boolean;
      }
): Promise<Order> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const patch =
    typeof updates === "string"
      ? { status: updates }
      : {
          ...(updates.status !== undefined ? { status: updates.status } : {}),
          ...(updates.tracking_number !== undefined
            ? { tracking_number: updates.tracking_number?.trim() || null }
            : {}),
          ...(updates.tracking_enabled !== undefined
            ? { tracking_enabled: Boolean(updates.tracking_enabled) }
            : {}),
        };

  const now = new Date().toISOString();
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const order = store.orders.find((o) => o.id === orderId && o.tenant_id === tenantId);
    if (!order) throw new Error("Order not found.");
    Object.assign(order, patch, { updated_at: now });
    return order;
  }

  const supabase = getClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ ...patch, updated_at: now })
    .eq("id", orderId)
    .eq("tenant_id", tenantId)
    .select("*, items:order_items(*)")
    .single();
  if (error) throw new Error(error.message);
  return data as Order;
}

export async function getPublicOrderByTrackingNumber(
  tenantId: string,
  rawTrackingNumber: string
): Promise<PublicOrderTracking | null> {
  const code = rawTrackingNumber.trim();
  if (!code) return null;

  let order: Order | null = null;

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    order =
      store.orders.find(
        (o) =>
          o.tenant_id === tenantId &&
          o.tracking_enabled === true &&
          o.tracking_number &&
          o.tracking_number.toLowerCase() === code.toLowerCase()
      ) ?? null;
  } else {
    const supabase = getClient();
    const { data } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("tenant_id", tenantId)
      .eq("tracking_enabled", true)
      .ilike("tracking_number", code)
      .limit(1)
      .maybeSingle();
    order = (data as Order | null) ?? null;
  }

  if (!order || !order.tracking_number) return null;

  return {
    order_number: order.order_number,
    tracking_number: order.tracking_number,
    status: order.status,
    city: order.city,
    payment_method: order.payment_method,
    total_amount: Number(order.total_amount) || 0,
    notes: order.notes,
    created_at: order.created_at,
    updated_at: order.updated_at,
    items: (order.items ?? []).map((item) => ({
      id: item.id,
      product_title: item.product_title,
      variant_name: item.variant_name,
      quantity: item.quantity,
      line_total: Number(item.line_total) || 0,
      image_url: item.image_url,
    })),
  };
}

export interface CheckoutInput {
  tenantId: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  postal_code?: string;
  payment_method: PaymentMethod;
  promo_code?: string;
  courier_rule_id?: string;
  redeem_points?: number;
  authenticated_customer_email?: string;
  notes?: string;
  items: {
    productId: string;
    variantId?: string | null;
    quantity: number;
  }[];
}

export async function createStorefrontOrder(input: CheckoutInput): Promise<Order> {
  const tenant = await resolveTenantByIdentifier(input.tenantId);
  if (!tenant) throw new Error("Store not found.");

  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    throw new Error(lock.message || "Checkout is locked because this store subscription is inactive.");
  }

  if (!input.items.length) {
    throw new Error("Your cart is empty.");
  }

  const theme = await getTenantThemeSettings(tenant.id);
  const matchedCourier = resolveCourierRule(
    theme?.shipping_rules,
    input.city,
    input.courier_rule_id
  );
  const shippingFee = matchedCourier ? Number(matchedCourier.fee) || 0 : 0;
  const courierCompany = matchedCourier ? matchedCourier.courier_name : null;

  const now = new Date().toISOString();
  const orderId = crypto.randomUUID();
  const orderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const trackingNumber = `TRK-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    let subtotal = 0;
    let totalCost = 0;
    const orderItems: OrderItem[] = [];

    for (const item of input.items) {
      const product = store.products.find(
        (p) => p.id === item.productId && p.tenant_id === tenant.id
      );
      if (!product) throw new Error("One of the products in your cart is unavailable.");
      const qty = Math.max(1, Number(item.quantity) || 1);
      const variant = item.variantId
        ? product.variants.find((v) => v.id === item.variantId)
        : undefined;
      const unitPrice = resolveVariantOfferPricing(product.price, variant).perUnitPrice;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      totalCost += product.cost_price * qty;

      product.stock = Math.max(0, product.stock - qty);
      if (variant) {
        variant.stock = Math.max(0, variant.stock - qty);
      }

      orderItems.push({
        id: crypto.randomUUID(),
        tenant_id: tenant.id,
        order_id: orderId,
        product_id: product.id,
        product_title: product.title,
        sku: variant?.sku || product.sku,
        variant_name: variant?.name ?? null,
        quantity: qty,
        unit_price: unitPrice,
        unit_cost: product.cost_price,
        line_total: lineTotal,
        image_url: product.image_url,
      });
    }

    const promoEval = input.promo_code?.trim()
      ? evaluatePromoCode(theme?.promo_codes, input.promo_code, subtotal)
      : { valid: false, promo: null, discountAmount: 0 };
    const discountAmount = promoEval.valid ? promoEval.discountAmount : 0;
    const appliedPromoCode = promoEval.valid && promoEval.promo ? promoEval.promo.code : null;

    let rewardsPointsRedeemed = 0;
    let rewardsDiscount = 0;
    const customerKey = `${tenant.id}:${(
      input.authenticated_customer_email || input.customer_email
    )
      .trim()
      .toLowerCase()}`;
    const customerCred = store.customerCredentials?.[customerKey];

    if (input.redeem_points && input.redeem_points > 0 && input.authenticated_customer_email) {
      const portal = await getCustomerPortalData(
        tenant.id,
        input.authenticated_customer_email,
        tenant.currency
      );
      const redemption = calculateRewardRedemption({
        requestedPoints: input.redeem_points,
        availablePoints: portal.pointsSummary.availablePoints,
        remainingSubtotal: Math.max(0, subtotal - discountAmount),
        pointValue: portal.pointsSummary.pointValue,
      });
      rewardsPointsRedeemed = redemption.redeemedPoints;
      rewardsDiscount = redemption.rewardsDiscount;
      if (customerCred && rewardsPointsRedeemed > 0) {
        customerCred.redeemed_points =
          Number(customerCred.redeemed_points || 0) + rewardsPointsRedeemed;
      }
    }

    const discountedMerchandise = Math.max(0, subtotal - discountAmount - rewardsDiscount);
    const totalAmount = discountedMerchandise + shippingFee;
    const rewardsPointsEarned = Math.floor(totalAmount / 100);

    const order: Order = {
      id: orderId,
      tenant_id: tenant.id,
      order_number: orderNumber,
      customer_name: input.customer_name.trim(),
      customer_email: input.customer_email.trim().toLowerCase(),
      customer_phone: input.customer_phone.trim(),
      shipping_address: input.shipping_address.trim(),
      city: input.city.trim(),
      postal_code: input.postal_code?.trim() || "",
      payment_method: input.payment_method,
      status: "Pending",
      tracking_number: trackingNumber,
      tracking_enabled: true,
      subtotal,
      discount_amount: discountAmount,
      promo_code: appliedPromoCode,
      rewards_points_redeemed: rewardsPointsRedeemed,
      rewards_discount: rewardsDiscount,
      rewards_points_earned: rewardsPointsEarned,
      shipping_fee: shippingFee,
      courier_company: courierCompany,
      total_amount: totalAmount,
      total_cost: totalCost,
      notes: input.notes?.trim() || null,
      created_at: now,
      updated_at: now,
      items: orderItems,
    };

    store.orders.unshift(order);

    const existingCust = store.customers.find(
      (c) => c.tenant_id === tenant.id && c.email === order.customer_email
    );
    if (existingCust) {
      existingCust.orders_count += 1;
      existingCust.total_spent += order.total_amount;
      existingCust.last_order_at = now;
      existingCust.updated_at = now;
    } else {
      store.customers.push({
        id: crypto.randomUUID(),
        tenant_id: tenant.id,
        full_name: order.customer_name,
        email: order.customer_email,
        phone: order.customer_phone,
        city: order.city,
        address: order.shipping_address,
        orders_count: 1,
        total_spent: order.total_amount,
        last_order_at: now,
        created_at: now,
        updated_at: now,
      });
    }

    return order;
  }

  const supabase = getClient();
  const productIds = input.items.map((i) => i.productId);
  const { data: dbProducts, error: prodErr } = await supabase
    .from("products")
    .select("*")
    .eq("tenant_id", tenant.id)
    .in("id", productIds);

  if (prodErr) throw new Error(prodErr.message);
  const prodMap = new Map(((dbProducts as Product[]) ?? []).map((p) => [p.id, p]));

  let subtotal = 0;
  let totalCost = 0;
  const orderItems: OrderItem[] = [];

  for (const item of input.items) {
    const product = prodMap.get(item.productId);
    if (!product) throw new Error("One of the products in your cart is unavailable.");
    const qty = Math.max(1, Number(item.quantity) || 1);
    const variant = item.variantId
      ? product.variants.find((v) => v.id === item.variantId)
      : undefined;
    const unitPrice = resolveVariantOfferPricing(Number(product.price), variant).perUnitPrice;
    const unitCost = Number(product.cost_price) || 0;
    const lineTotal = unitPrice * qty;

    subtotal += lineTotal;
    totalCost += unitCost * qty;

    orderItems.push({
      id: crypto.randomUUID(),
      tenant_id: tenant.id,
      order_id: orderId,
      product_id: product.id,
      product_title: product.title,
      sku: variant?.sku || product.sku,
      variant_name: variant?.name ?? null,
      quantity: qty,
      unit_price: unitPrice,
      unit_cost: unitCost,
      line_total: lineTotal,
      image_url: product.image_url,
    });
  }

  const promoEval = input.promo_code?.trim()
    ? evaluatePromoCode(theme?.promo_codes, input.promo_code, subtotal)
    : { valid: false, promo: null, discountAmount: 0 };
  const discountAmount = promoEval.valid ? promoEval.discountAmount : 0;
  const appliedPromoCode = promoEval.valid && promoEval.promo ? promoEval.promo.code : null;
  const totalAmount = Math.max(0, subtotal - discountAmount) + shippingFee;

  const { data: createdOrder, error: orderErr } = await supabase
    .from("orders")
    .insert({
      id: orderId,
      tenant_id: tenant.id,
      order_number: orderNumber,
      customer_name: input.customer_name.trim(),
      customer_email: input.customer_email.trim().toLowerCase(),
      customer_phone: input.customer_phone.trim(),
      shipping_address: input.shipping_address.trim(),
      city: input.city.trim(),
      postal_code: input.postal_code?.trim() || "",
      payment_method: input.payment_method,
      status: "Pending",
      tracking_number: trackingNumber,
      tracking_enabled: true,
      subtotal,
      discount_amount: discountAmount,
      promo_code: appliedPromoCode,
      shipping_fee: shippingFee,
      courier_company: courierCompany,
      total_amount: totalAmount,
      total_cost: totalCost,
      notes: input.notes?.trim() || null,
    })
    .select("*")
    .single();
  if (orderErr) throw new Error(orderErr.message);

  const { error: itemsErr } = await supabase.from("order_items").insert(orderItems);
  if (itemsErr) throw new Error(itemsErr.message);

  for (const item of input.items) {
    await supabase.rpc("deduct_product_stock", {
      p_tenant_id: tenant.id,
      p_product_id: item.productId,
      p_qty: Math.max(1, Number(item.quantity) || 1),
      p_variant_id: item.variantId ?? null,
    });
  }

  const { data: existingCustomer } = await supabase
    .from("customers")
    .select("*")
    .eq("tenant_id", tenant.id)
    .ilike("email", input.customer_email.trim().toLowerCase())
    .maybeSingle();

  await supabase.from("customers").upsert(
    {
      tenant_id: tenant.id,
      full_name: input.customer_name.trim(),
      email: input.customer_email.trim().toLowerCase(),
      phone: input.customer_phone.trim(),
      city: input.city.trim(),
      address: input.shipping_address.trim(),
      orders_count: (existingCustomer?.orders_count ?? 0) + 1,
      total_spent: Number(existingCustomer?.total_spent ?? 0) + totalAmount,
      last_order_at: now,
      updated_at: now,
    },
    { onConflict: "tenant_id,email" }
  );

  invalidateTenantReadCaches(tenant.id);
  return { ...(createdOrder as Order), items: orderItems };
}

// ============================================================================
// Marketing Expenses & ROI Analytics
// ============================================================================
export async function getTenantRoiAnalytics(
  tenantId: string
): Promise<{ summary: RoiSummary; expenses: AdSpend[] }> {
  const cached = roiAnalyticsCache.get(tenantId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let result: { summary: RoiSummary; expenses: AdSpend[] };
  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const orders = store.orders.filter((o) => o.tenant_id === tenantId);
    const expenses = store.marketingExpenses
      .filter((e) => e.tenant_id === tenantId)
      .sort((a, b) => b.spend_date.localeCompare(a.spend_date));
    result = { summary: computeRoiSummary(orders, expenses), expenses };
  } else {
    const supabase = getClient();
    const [{ data: orders }, { data: expenses }] = await Promise.all([
      supabase
        .from("orders")
        .select("status, total_amount, total_cost, created_at")
        .eq("tenant_id", tenantId),
      supabase
        .from("marketing_expenses")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("spend_date", { ascending: false }),
    ]);

    const safeOrders =
      (orders as Pick<Order, "status" | "total_amount" | "total_cost" | "created_at">[]) ?? [];
    const safeExpenses = (expenses as AdSpend[]) ?? [];
    result = {
      summary: computeRoiSummary(safeOrders, safeExpenses),
      expenses: safeExpenses,
    };
  }

  roiAnalyticsCache.set(tenantId, {
    value: result,
    expiresAt: Date.now() + 20_000,
  });
  return result;
}

export async function addTenantMarketingExpense(
  tenantId: string,
  payload: {
    spend_date: string;
    channel: string;
    campaign_name: string;
    amount: number;
    notes?: string;
  }
): Promise<AdSpend> {
  const tenant = await resolveTenantByIdentifier(tenantId);
  if (!tenant) throw new Error("Tenant not found.");
  const lock = getTenantLockState(tenant);
  if (lock.locked) throw new Error(lock.message || "Tenant account is locked.");

  const record: AdSpend = {
    id: crypto.randomUUID(),
    tenant_id: tenantId,
    spend_date: payload.spend_date,
    channel: payload.channel.trim(),
    campaign_name: payload.campaign_name.trim(),
    amount: Math.max(0, Number(payload.amount) || 0),
    notes: payload.notes?.trim() || null,
    created_at: new Date().toISOString(),
  };

  if (!hasLiveSupabase()) {
    getDemoStore().marketingExpenses.unshift(record);
    return record;
  }

  const supabase = getClient();
  const { data, error } = await supabase
    .from("marketing_expenses")
    .insert(record)
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await supabase.from("ad_spends").insert(record);
  roiAnalyticsCache.delete(tenantId);
  return data as AdSpend;
}

// ============================================================================
// Super Admin: Tenants, Onboarding, Subscriptions, MRR & Custom Domains
// ============================================================================
export interface TenantQueryOptions {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  plan?: string;
}

export async function getSuperadminMetrics(): Promise<SuperadminMetrics> {
  let tenants: Tenant[] = [];
  if (!hasLiveSupabase()) {
    tenants = getDemoStore().tenants;
  } else {
    const { data } = await getClient().from("tenants").select("*");
    tenants = (data as Tenant[]) ?? [];
  }

  let activeTenants = 0;
  let expiredTenants = 0;
  let suspendedTenants = 0;
  let customDomainsConnected = 0;
  let totalMrr = 0;

  for (const t of tenants) {
    const lock = getTenantLockState(t);
    if (t.is_suspended) {
      suspendedTenants += 1;
    } else if (lock.reason === "expired") {
      expiredTenants += 1;
    } else {
      activeTenants += 1;
      totalMrr += Number(t.monthly_fee) || 0;
    }
    if (t.custom_domain) {
      customDomainsConnected += 1;
    }
  }

  return {
    totalTenants: tenants.length,
    activeTenants,
    expiredTenants,
    suspendedTenants,
    customDomainsConnected,
    totalMrr,
  };
}

export async function getPaginatedTenants(
  opts: TenantQueryOptions
): Promise<PaginatedResult<Tenant>> {
  const { page, limit, from, to } = normalizePagination(opts.page, opts.limit, 10);
  const q = opts.q?.trim().toLowerCase() || "";
  const status = opts.status?.trim().toLowerCase() || "all";
  const plan = opts.plan?.trim() || "all";

  if (!hasLiveSupabase()) {
    let list = [...getDemoStore().tenants];

    if (q) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q) ||
          t.support_email.toLowerCase().includes(q) ||
          (t.custom_domain && t.custom_domain.toLowerCase().includes(q)) ||
          (t.root_domain && t.root_domain.toLowerCase().includes(q)) ||
          (t.subdomain && t.subdomain.toLowerCase().includes(q))
      );
    }

    if (status !== "all") {
      list = list.filter((t) => {
        const lock = getTenantLockState(t);
        if (status === "suspended") return t.is_suspended;
        if (status === "expired") return !t.is_suspended && lock.reason === "expired";
        if (status === "active") return !lock.locked;
        return t.subscription_status.toLowerCase() === status;
      });
    }

    if (plan !== "all") {
      list = list.filter((t) => t.subscription_plan.toLowerCase() === plan.toLowerCase());
    }

    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    return {
      items: list.slice(start, start + limit),
      total,
      page: safePage,
      limit,
      totalPages,
    };
  }

  const supabase = getClient();
  let query = supabase.from("tenants").select("*", { count: "exact" });

  if (q) {
    query = query.or(
      `name.ilike.%${q}%,slug.ilike.%${q}%,support_email.ilike.%${q}%,custom_domain.ilike.%${q}%,root_domain.ilike.%${q}%,subdomain.ilike.%${q}%`
    );
  }
  if (plan !== "all") {
    query = query.eq("subscription_plan", plan);
  }
  if (status === "suspended") {
    query = query.eq("is_suspended", true);
  } else if (status === "expired") {
    query = query
      .eq("is_suspended", false)
      .or(`subscription_status.eq.expired,subscription_expires_at.lte.${new Date().toISOString()}`);
  } else if (status === "active") {
    query = query
      .eq("is_suspended", false)
      .neq("subscription_status", "expired")
      .gt("subscription_expires_at", new Date().toISOString());
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    items: (data as Tenant[]) ?? [],
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export interface CreateTenantBrandInput {
  name: string;
  slug?: string;
  ownerEmail: string;
  ownerPassword: string;
  subscriptionPlan: SubscriptionPlan;
  monthlyFee: number;
  expiresAt: string;
  subdomain?: string;
  customDomain?: string;
  currency?: string;
}

export async function createBrandTenant(input: CreateTenantBrandInput): Promise<Tenant> {
  const now = new Date().toISOString();
  const cleanSlug = slugify(input.slug || input.name) || `brand-${Date.now().toString().slice(-4)}`;
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "platform.local")
    .replace(/:\d+$/, "")
    .toLowerCase();
  const cleanSubdomain =
    input.subdomain?.trim().toLowerCase() || `${cleanSlug}.${rootDomain}`;
  const rawCustomInput = input.customDomain?.trim() || "";
  const normalizedDomain = rawCustomInput ? normalizeCustomDomainPair(rawCustomInput) : null;
  const cleanCustomDomain = normalizedDomain?.customDomain ?? null;
  const cleanRootDomain = normalizedDomain?.rootDomain ?? null;

  const tenant: Tenant = {
    id: crypto.randomUUID(),
    slug: cleanSlug,
    name: input.name.trim(),
    tagline: "Modern Direct-to-Consumer Brand Store",
    logo_url: null,
    theme_color: "#1d4332",
    accent_color: "#c5a869",
    currency: input.currency || "USD",
    support_email: input.ownerEmail.trim().toLowerCase(),
    support_phone: "",
    address: "",
    subdomain: cleanSubdomain,
    custom_domain: cleanCustomDomain,
    root_domain: cleanRootDomain,
    custom_domain_verified: false,
    domain_verified: false,
    domain_verification_json: {},
    monthly_fee: Math.max(0, Number(input.monthlyFee) || 0),
    is_suspended: false,
    subscription_plan: input.subscriptionPlan,
    subscription_status: "active",
    subscription_expires_at: new Date(input.expiresAt).toISOString(),
    seo_title: `${input.name.trim()} | Official Store`,
    seo_description: `Shop official products from ${input.name.trim()}.`,
    created_at: now,
    updated_at: now,
  };

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    if (store.tenants.some((t) => t.slug === cleanSlug)) {
      throw new Error(`Store slug "${cleanSlug}" already exists.`);
    }
    if (
      cleanCustomDomain &&
      store.tenants.some(
        (t) =>
          t.custom_domain?.toLowerCase() === cleanCustomDomain ||
          (cleanRootDomain && t.root_domain?.toLowerCase() === cleanRootDomain)
      )
    ) {
      throw new Error(`Custom domain "${cleanCustomDomain}" is already assigned.`);
    }

    store.tenants.unshift(tenant);
    store.themeSettings.push({
      id: `theme-${tenant.id}`,
      tenant_id: tenant.id,
      theme_color: tenant.theme_color,
      accent_color: tenant.accent_color,
      background_color: "#f6f2ea",
      font_family: "Inter",
      announcement_bar: `Welcome to ${tenant.name}`,
      header_style: "centered",
      footer_text: tenant.name,
      logo_url: null,
      created_at: now,
      updated_at: now,
    });
    store.pages.push({
      id: crypto.randomUUID(),
      tenant_id: tenant.id,
      slug: "home",
      title: "Home",
      is_published: true,
      seo_title: tenant.seo_title,
      seo_description: tenant.seo_description,
      blocks: [
        {
          id: `blk_${Date.now()}`,
          type: "hero_banner",
          data: {
            badge: tenant.name,
            headline: `The Art of ${tenant.name}`,
            subheadline: "Authentic | Natural | Premium",
            ctaLabel: "Shop The Collection",
            ctaHref: "/shop",
            imageUrl: "/images/editorial-botanical-hero.jpg",
          },
        },
        {
          id: `blk_grid_${Date.now()}`,
          type: "product_grid",
          data: {
            title: "Featured Products",
            subtitle: "Top picks & exclusive savings ready to order",
            limit: 8,
            onlyFeatured: false,
          },
        },
        {
          id: `blk_promise_${Date.now()}`,
          type: "feature_highlights",
          data: {
            title: "Our Ingredient Promise",
            items: [
              { title: "100% Natural", icon: "natural" },
              { title: "Botanical Formulas", icon: "botanical" },
              { title: "Cruelty-Free", icon: "cruelty_free" },
            ],
          },
        },
      ],
      created_at: now,
      updated_at: now,
    });
    store.subscriptions.unshift({
      id: crypto.randomUUID(),
      tenant_id: tenant.id,
      plan: tenant.subscription_plan,
      monthly_fee: tenant.monthly_fee,
      status: "active",
      starts_at: now,
      expires_at: tenant.subscription_expires_at,
      notes: "Initial brand onboarding",
      created_at: now,
    });
    store.ownerCredentials[tenant.support_email] = {
      email: tenant.support_email,
      password: input.ownerPassword,
      tenantId: tenant.id,
    };

    invalidateEdgeTenantCache();
    return tenant;
  }

  const supabase = getClient();
  const { data: insertedTenant, error: tenantErr } = await supabase
    .from("tenants")
    .insert({
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      tagline: tenant.tagline,
      theme_color: tenant.theme_color,
      accent_color: tenant.accent_color,
      currency: tenant.currency,
      support_email: tenant.support_email,
      subdomain: tenant.subdomain,
      custom_domain: tenant.custom_domain,
      root_domain: tenant.root_domain ?? null,
      custom_domain_verified: false,
      domain_verified: false,
      monthly_fee: tenant.monthly_fee,
      is_suspended: false,
      subscription_plan: tenant.subscription_plan,
      subscription_status: "active",
      subscription_expires_at: tenant.subscription_expires_at,
      seo_title: tenant.seo_title,
      seo_description: tenant.seo_description,
    })
    .select("*")
    .single();
  if (tenantErr) throw new Error(tenantErr.message);

  // Create or link owner user in Supabase Auth with tenant_id claim
  const adminPasswordHash = hashCustomerPassword(input.ownerPassword);
  const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
    email: tenant.support_email,
    password: input.ownerPassword,
    email_confirm: true,
    app_metadata: {
      tenant_id: tenant.id,
      tenant_slug: tenant.slug,
      role: "owner",
      admin_password_hash: adminPasswordHash,
    },
  });

  let ownerAuthUser = authData?.user ?? null;
  if (authErr || !ownerAuthUser) {
    const existingAuthUser = await findSupabaseAuthUserByEmail(tenant.support_email);
    if (existingAuthUser) {
      const { data: otherProfile } = await supabase
        .from("profiles")
        .select("tenant_id")
        .eq("id", existingAuthUser.id)
        .maybeSingle();

      if (otherProfile?.tenant_id && otherProfile.tenant_id !== tenant.id) {
        await supabase.from("tenants").delete().eq("id", tenant.id);
        throw new Error(`Owner email ${tenant.support_email} is already assigned to another store.`);
      }

      const { data: updatedAuth, error: updAuthErr } = await supabase.auth.admin.updateUserById(
        existingAuthUser.id,
        {
          password: input.ownerPassword,
          email_confirm: true,
          app_metadata: {
            ...(existingAuthUser.app_metadata ?? {}),
            tenant_id: tenant.id,
            tenant_slug: tenant.slug,
            role: "owner",
            admin_password_hash: adminPasswordHash,
          },
        }
      );
      if (updAuthErr || !updatedAuth.user) {
        await supabase.from("tenants").delete().eq("id", tenant.id);
        throw new Error(`Owner signup failed: ${updAuthErr?.message || authErr?.message}`);
      }
      ownerAuthUser = updatedAuth.user;
    } else {
      await supabase.from("tenants").delete().eq("id", tenant.id);
      throw new Error(`Owner signup failed: ${authErr?.message || "Could not create owner user."}`);
    }
  }

  if (ownerAuthUser) {
    const baseProfile = {
      id: ownerAuthUser.id,
      tenant_id: tenant.id,
      full_name: `${tenant.name} Owner`,
      email: tenant.support_email,
      role: "owner",
    };
    const { error: profErr } = await supabase.from("profiles").upsert({
      ...baseProfile,
      is_active: true,
    });
    if (profErr) {
      await supabase.from("profiles").upsert(baseProfile);
    }
  }

  await supabase.from("tenant_theme_settings").insert({
    tenant_id: tenant.id,
    theme_color: tenant.theme_color,
    accent_color: tenant.accent_color,
    background_color: "#f6f2ea",
    font_family: "Inter",
    announcement_bar: `Welcome to ${tenant.name}`,
    header_style: "centered",
    footer_text: tenant.name,
  });

  const homePagePayload = {
    tenant_id: tenant.id,
    slug: "home",
    title: "Home",
    is_published: true,
    seo_title: tenant.seo_title,
    seo_description: tenant.seo_description,
    blocks: [
      {
        id: `blk_${Date.now()}`,
        type: "hero_banner",
        data: {
          badge: tenant.name,
          headline: `The Art of ${tenant.name}`,
          subheadline: "Authentic | Natural | Premium",
          ctaLabel: "Shop The Collection",
          ctaHref: "/shop",
          imageUrl: "/images/editorial-botanical-hero.jpg",
        },
      },
      {
        id: `blk_grid_${Date.now()}`,
        type: "product_grid",
        data: {
          title: "Featured Products",
          subtitle: "Top picks & exclusive savings ready to order",
          limit: 8,
          onlyFeatured: false,
        },
      },
      {
        id: `blk_promise_${Date.now()}`,
        type: "feature_highlights",
        data: {
          title: "Our Ingredient Promise",
          items: [
            { title: "100% Natural", icon: "natural" },
            { title: "Botanical Formulas", icon: "botanical" },
            { title: "Cruelty-Free", icon: "cruelty_free" },
          ],
        },
      },
    ],
  };

  await Promise.all([
    supabase.from("tenant_pages").insert(homePagePayload),
    supabase.from("pages").insert(homePagePayload),
    supabase.from("subscriptions").insert({
      tenant_id: tenant.id,
      plan: tenant.subscription_plan,
      monthly_fee: tenant.monthly_fee,
      status: "active",
      starts_at: now,
      expires_at: tenant.subscription_expires_at,
      notes: "Initial brand onboarding",
    }),
  ]);

  invalidateEdgeTenantCache();
  return insertedTenant as Tenant;
}

export async function updateTenantSubscriptionOrState(
  tenantId: string,
  updates: {
    name?: string;
    support_email?: string;
    is_suspended?: boolean;
    subscription_plan?: SubscriptionPlan;
    subscription_status?: SubscriptionStatus;
    subscription_expires_at?: string;
    monthly_fee?: number;
    extendDays?: number;
    subdomain?: string | null;
    custom_domain?: string | null;
    root_domain?: string | null;
    custom_domain_verified?: boolean;
    domain_verified?: boolean;
    domain_verification_json?: Record<string, unknown>;
  }
): Promise<Tenant> {
  const existing = await resolveTenantByIdentifier(tenantId);
  if (!existing) throw new Error("Tenant not found.");

  const now = new Date();
  let nextExpiresAt = updates.subscription_expires_at ?? existing.subscription_expires_at;

  if (updates.extendDays && updates.extendDays > 0) {
    const baseMs = Math.max(now.getTime(), new Date(existing.subscription_expires_at).getTime());
    nextExpiresAt = new Date(baseMs + updates.extendDays * 86400_000).toISOString();
  }

  const nextStatus: SubscriptionStatus =
    updates.subscription_status ??
    (new Date(nextExpiresAt).getTime() > now.getTime() ? "active" : "expired");

  const resolvedVerified =
    updates.domain_verified ?? updates.custom_domain_verified;

  let nextCustomDomain = updates.custom_domain;
  let nextRootDomain = updates.root_domain;
  if (updates.custom_domain !== undefined) {
    if (!updates.custom_domain) {
      nextCustomDomain = null;
      nextRootDomain = updates.root_domain ?? null;
    } else {
      const pair = normalizeCustomDomainPair(updates.custom_domain);
      nextCustomDomain = pair.customDomain;
      nextRootDomain = updates.root_domain ?? pair.rootDomain;

      const conflictByCustom = await resolveTenantByHost(nextCustomDomain);
      const conflictByRoot = await resolveTenantByHost(nextRootDomain);
      const conflict =
        conflictByCustom && conflictByCustom.id !== existing.id
          ? conflictByCustom
          : conflictByRoot && conflictByRoot.id !== existing.id
            ? conflictByRoot
            : null;
      if (conflict) {
        throw new Error(
          `Custom domain "${nextCustomDomain}" is already assigned to store "${conflict.name}" (${conflict.support_email || conflict.slug}).`
        );
      }
    }
  }

  const patch: Partial<Tenant> = {
    ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
    ...(updates.support_email !== undefined && updates.support_email.trim()
      ? { support_email: updates.support_email.trim().toLowerCase() }
      : {}),
    ...(updates.is_suspended !== undefined ? { is_suspended: updates.is_suspended } : {}),
    ...(updates.subscription_plan !== undefined
      ? { subscription_plan: updates.subscription_plan }
      : {}),
    subscription_status: nextStatus,
    subscription_expires_at: nextExpiresAt,
    ...(updates.monthly_fee !== undefined ? { monthly_fee: updates.monthly_fee } : {}),
    ...(updates.subdomain !== undefined ? { subdomain: updates.subdomain } : {}),
    ...(nextCustomDomain !== undefined ? { custom_domain: nextCustomDomain } : {}),
    ...(nextRootDomain !== undefined ? { root_domain: nextRootDomain } : {}),
    ...(resolvedVerified !== undefined
      ? { custom_domain_verified: resolvedVerified, domain_verified: resolvedVerified }
      : {}),
    ...(updates.domain_verification_json !== undefined
      ? { domain_verification_json: updates.domain_verification_json }
      : {}),
    updated_at: now.toISOString(),
  };

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const target = store.tenants.find((t) => t.id === existing.id);
    if (!target) throw new Error("Tenant not found.");
    Object.assign(target, patch);

    if (updates.extendDays || updates.subscription_plan || updates.monthly_fee !== undefined) {
      store.subscriptions.unshift({
        id: crypto.randomUUID(),
        tenant_id: target.id,
        plan: target.subscription_plan,
        monthly_fee: target.monthly_fee,
        status: target.is_suspended ? "suspended" : target.subscription_status,
        starts_at: now.toISOString(),
        expires_at: target.subscription_expires_at,
        notes: updates.extendDays
          ? `Extended by ${updates.extendDays} days via Super Admin`
          : "Updated via Super Admin",
        created_at: now.toISOString(),
      });
    }

    invalidateEdgeTenantCache();
    return target;
  }

  const supabase = getClient();
  const { data, error } = await supabase
    .from("tenants")
    .update(patch)
    .eq("id", existing.id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  if (updates.extendDays || updates.subscription_plan || updates.monthly_fee !== undefined) {
    await supabase.from("subscriptions").insert({
      tenant_id: existing.id,
      plan: (data as Tenant).subscription_plan,
      monthly_fee: (data as Tenant).monthly_fee,
      status: (data as Tenant).is_suspended ? "suspended" : (data as Tenant).subscription_status,
      starts_at: now.toISOString(),
      expires_at: (data as Tenant).subscription_expires_at,
      notes: updates.extendDays
        ? `Extended by ${updates.extendDays} days via Super Admin`
        : "Updated via Super Admin",
    });
  }

  invalidateEdgeTenantCache();
  invalidateTenantReadCaches(existing.id);
  return data as Tenant;
}

async function verifyAdminAuthUser(cleanEmail: string, password: string) {
  const primaryClient = createSupabaseAuthVerifierClient();
  const primaryRes = await primaryClient.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (!primaryRes.error && primaryRes.data.user) {
    return primaryRes.data.user;
  }

  const lastErrMsg = primaryRes.error?.message || "";
  if (/api key/i.test(lastErrMsg)) {
    const fallbackClient = createSupabaseAnonVerifierClient();
    if (fallbackClient) {
      const fallbackRes = await fallbackClient.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (!fallbackRes.error && fallbackRes.data.user) {
        return fallbackRes.data.user;
      }
    }
  }

  const authUser = await findSupabaseAuthUserByEmail(cleanEmail);
  const adminHash = authUser?.app_metadata?.admin_password_hash as string | undefined;
  if (authUser && adminHash && verifyCustomerPasswordHash(password, adminHash)) {
    return authUser;
  }

  throw new Error("Invalid email or password.");
}

async function fetchProfileRowSafe(
  supabase: ReturnType<typeof getClient>,
  query: { by: "id"; id: string } | { by: "tenantEmail"; tenantId: string; email: string }
): Promise<{
  tenant_id?: string;
  full_name?: string;
  role?: string;
  permissions?: unknown;
  is_active?: boolean;
} | null> {
  const buildBase = (cols: string) => {
    const q = supabase.from("profiles").select(cols);
    return query.by === "id"
      ? q.eq("id", query.id).maybeSingle()
      : q.eq("tenant_id", query.tenantId).ilike("email", query.email).limit(1).maybeSingle();
  };

  const full = await buildBase("tenant_id, full_name, role, permissions, is_active");
  if (!full.error) {
    return (full.data as Record<string, unknown> | null) ?? null;
  }
  const basic = await buildBase("tenant_id, full_name, role");
  return (basic.data as Record<string, unknown> | null) ?? null;
}

async function isEmailAdminForTenant(tenantId: string, cleanEmail: string): Promise<boolean> {
  if (!cleanEmail) return false;

  if (!hasLiveSupabase()) {
    const store = ensureStoreUsersInitialized(tenantId);
    const tenant = store.tenants.find((t) => t.id === tenantId);
    return (
      store.storeUsers.some(
        (u) => u.tenant_id === tenantId && u.email.toLowerCase() === cleanEmail
      ) ||
      Boolean(
        store.ownerCredentials[cleanEmail] &&
          store.ownerCredentials[cleanEmail].tenantId === tenantId
      ) ||
      Boolean(tenant && tenant.support_email.toLowerCase() === cleanEmail) ||
      cleanEmail === "test@estore.com"
    );
  }

  const supabase = getClient();
  const [{ data: profileMatch }, { data: tenantMatch }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("tenants")
      .select("id, support_email")
      .eq("id", tenantId)
      .maybeSingle(),
  ]);

  if (profileMatch) return true;
  if (
    tenantMatch &&
    typeof tenantMatch.support_email === "string" &&
    tenantMatch.support_email.trim().toLowerCase() === cleanEmail
  ) {
    return true;
  }
  const authUser = await findSupabaseAuthUserByEmail(cleanEmail);
  if (
    authUser &&
    authUser.app_metadata?.tenant_id === tenantId &&
    authUser.app_metadata?.role !== "customer"
  ) {
    return true;
  }
  return false;
}

export async function authenticateTenantOwner(
  tenantId: string,
  email: string,
  password: string
): Promise<{
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  permissions: AdminPermission[];
}> {
  const cleanEmail = email.trim().toLowerCase();

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    store.storeUsers ??= [];
    const teamUser = store.storeUsers.find(
      (u) => u.tenant_id === tenantId && u.email.toLowerCase() === cleanEmail
    );
    if (teamUser) {
      if (!teamUser.is_active) {
        throw new Error("This user account has been deactivated by the store admin.");
      }
      if (teamUser.password !== password) {
        throw new Error("Invalid email or password.");
      }
      return {
        userId: teamUser.id,
        email: teamUser.email,
        fullName: teamUser.full_name,
        role: teamUser.role,
        permissions: normalizeAdminPermissions(teamUser.role, teamUser.permissions),
      };
    }

    const cred = store.ownerCredentials[cleanEmail];
    if (cred && cred.tenantId === tenantId) {
      if (cred.password !== password) {
        throw new Error("Invalid email or password.");
      }
      return {
        userId: `demo-${tenantId}`,
        email: cleanEmail,
        fullName: "Store Admin",
        role: "owner",
        permissions: normalizeAdminPermissions("owner"),
      };
    }
    const tenant = store.tenants.find((t) => t.id === tenantId);
    if (
      tenant &&
      (cleanEmail === tenant.support_email.toLowerCase() ||
        cleanEmail === "test@estore.com")
    ) {
      if (password !== "12345678") {
        throw new Error("Invalid email or password.");
      }
      return {
        userId: `demo-${tenantId}`,
        email: cleanEmail,
        fullName: "Store Admin",
        role: "owner",
        permissions: normalizeAdminPermissions("owner"),
      };
    }
    throw new Error("Invalid store admin or staff credentials for this tenant.");
  }

  const supabase = getClient();
  const user = await verifyAdminAuthUser(cleanEmail, password);
  const metaTenant = user.app_metadata?.tenant_id as string | undefined;

  const [profileById, profileByTenantEmail, tenantRow] = await Promise.all([
    fetchProfileRowSafe(supabase, { by: "id", id: user.id }),
    fetchProfileRowSafe(supabase, { by: "tenantEmail", tenantId, email: cleanEmail }),
    resolveTenantByIdentifier(tenantId),
  ]);

  const matchedProfile = profileByTenantEmail ?? profileById;
  if (matchedProfile?.is_active === false || user.app_metadata?.is_active === false) {
    throw new Error("This user account has been deactivated by the store admin.");
  }

  const isSupportOwner =
    Boolean(tenantRow?.support_email) &&
    tenantRow!.support_email.trim().toLowerCase() === cleanEmail;

  const authorizedForTenant =
    profileByTenantEmail?.tenant_id === tenantId ||
    profileById?.tenant_id === tenantId ||
    metaTenant === tenantId ||
    isSupportOwner;

  if (!authorizedForTenant) {
    throw new Error("Access denied: this account does not belong to the selected store.");
  }

  const metaRole = user.app_metadata?.role as string | undefined;
  let role: AdminRole =
    metaRole === "manager" || metaRole === "staff" || metaRole === "owner" ? metaRole : "owner";
  let fullName = (user.user_metadata?.full_name as string) || user.email || cleanEmail;
  let explicitPermissions: AdminPermission[] | undefined = Array.isArray(
    user.app_metadata?.permissions
  )
    ? (user.app_metadata?.permissions as AdminPermission[])
    : undefined;

  if (matchedProfile && (matchedProfile.tenant_id === tenantId || isSupportOwner)) {
    if (
      matchedProfile.role === "manager" ||
      matchedProfile.role === "staff" ||
      matchedProfile.role === "owner"
    ) {
      role = matchedProfile.role;
    }
    if (typeof matchedProfile.full_name === "string" && matchedProfile.full_name.trim()) {
      fullName = matchedProfile.full_name;
    }
    if (Array.isArray(matchedProfile.permissions)) {
      explicitPermissions = matchedProfile.permissions as AdminPermission[];
    }
  } else if (isSupportOwner) {
    fullName = tenantRow?.name ? `${tenantRow.name} Owner` : fullName;
    role = "owner";
  }

  return {
    userId: user.id,
    email: user.email || cleanEmail,
    fullName,
    role,
    permissions: normalizeAdminPermissions(role, explicitPermissions),
  };
}

export async function authenticateAdminAutoResolve(
  email: string,
  password: string
): Promise<{
  tenant: Tenant;
  authResult: {
    userId: string;
    email: string;
    fullName: string;
    role: AdminRole;
    permissions: AdminPermission[];
  };
}> {
  const cleanEmail = email.trim().toLowerCase();

  if (!hasLiveSupabase()) {
    const resolved = await resolveTenantForAdminEmail(cleanEmail);
    const tenant = resolved ?? (await resolveTenantByIdentifier("demo"));
    if (!tenant) throw new Error("Store tenant could not be resolved.");
    const authResult = await authenticateTenantOwner(tenant.id, cleanEmail, password);
    return { tenant, authResult };
  }

  const supabase = getClient();
  const user = await verifyAdminAuthUser(cleanEmail, password);
  let resolvedTenantId = user.app_metadata?.tenant_id as string | undefined;
  const metaRole = user.app_metadata?.role as string | undefined;
  let role: AdminRole =
    metaRole === "manager" || metaRole === "staff" || metaRole === "owner" ? metaRole : "owner";
  let fullName = (user.user_metadata?.full_name as string) || user.email || cleanEmail;
  let explicitPermissions: AdminPermission[] | undefined = Array.isArray(
    user.app_metadata?.permissions
  )
    ? (user.app_metadata?.permissions as AdminPermission[])
    : undefined;

  const profile = await fetchProfileRowSafe(supabase, { by: "id", id: user.id });

  if (profile?.is_active === false || user.app_metadata?.is_active === false) {
    throw new Error("This user account has been deactivated by the store admin.");
  }

  if (profile) {
    resolvedTenantId = resolvedTenantId || (profile.tenant_id as string | undefined);
    if (profile.role === "manager" || profile.role === "staff" || profile.role === "owner") {
      role = profile.role;
    }
    if (typeof profile.full_name === "string" && profile.full_name.trim()) {
      fullName = profile.full_name;
    }
    if (Array.isArray(profile.permissions)) {
      explicitPermissions = profile.permissions as AdminPermission[];
    }
  }

  const tenant = resolvedTenantId
    ? await resolveTenantByIdentifier(resolvedTenantId)
    : await resolveTenantForAdminEmail(cleanEmail);

  if (!tenant) {
    throw new Error("No store is linked to this admin account.");
  }

  return {
    tenant,
    authResult: {
      userId: user.id,
      email: user.email || cleanEmail,
      fullName,
      role,
      permissions: normalizeAdminPermissions(role, explicitPermissions),
    },
  };
}

export async function resolveTenantForAdminEmail(email: string): Promise<Tenant | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  if (!hasLiveSupabase()) {
    const store = getDemoStore();
    const teamUser = store.storeUsers.find((u) => u.email.toLowerCase() === cleanEmail);
    if (teamUser) {
      return resolveTenantByIdentifier(teamUser.tenant_id);
    }
    const ownerCred = store.ownerCredentials[cleanEmail];
    if (ownerCred) {
      return resolveTenantByIdentifier(ownerCred.tenantId);
    }
    const bySupport = store.tenants.find(
      (t) => t.support_email.toLowerCase() === cleanEmail
    );
    return bySupport ?? null;
  }

  const supabase = getClient();
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("tenant_id")
    .ilike("email", cleanEmail)
    .limit(1)
    .maybeSingle();

  if (profileRow?.tenant_id) {
    return resolveTenantByIdentifier(profileRow.tenant_id as string);
  }

  const { data: bySupport } = await supabase
    .from("tenants")
    .select("*")
    .ilike("support_email", cleanEmail)
    .limit(1)
    .maybeSingle();

  return (bySupport as Tenant | null) ?? null;
}

// ============================================================================
// Team Users & Role Rights Management
// ============================================================================
function ensureStoreUsersInitialized(tenantId: string) {
  const store = getDemoStore();
  store.storeUsers ??= [];
  const hasAnyForTenant = store.storeUsers.some((u) => u.tenant_id === tenantId);
  if (!hasAnyForTenant) {
    const tenant = store.tenants.find((t) => t.id === tenantId);
    store.storeUsers.push({
      id: `usr-owner-${tenantId.slice(0, 8)}`,
      tenant_id: tenantId,
      full_name: tenant ? `${tenant.name} Admin` : "Store Admin",
      email: "test@estore.com",
      password: "12345678",
      role: "owner",
      permissions: normalizeAdminPermissions("owner"),
      is_active: true,
      created_at: new Date().toISOString(),
    });
  }
  return store;
}

export async function listStoreUsers(tenantId: string): Promise<StoreUserAccount[]> {
  if (!hasLiveSupabase()) {
    const store = ensureStoreUsersInitialized(tenantId);
    return store.storeUsers
      .filter((u) => u.tenant_id === tenantId)
      .map((u) => {
        const { password: _removed, ...rest } = u;
        void _removed;
        return {
          ...rest,
          permissions: normalizeAdminPermissions(u.role, u.permissions),
        };
      });
  }

  const supabase = getClient();
  const fullRes = await supabase
    .from("profiles")
    .select("id, tenant_id, full_name, email, role, permissions, is_active, created_at")
    .eq("tenant_id", tenantId);

  const rows = fullRes.error
    ? ((
        await supabase
          .from("profiles")
          .select("id, tenant_id, full_name, email, role, created_at")
          .eq("tenant_id", tenantId)
      ).data as Record<string, unknown>[] | null) ?? []
    : ((fullRes.data as Record<string, unknown>[] | null) ?? []);

  return rows.map((row) => {
    const role: AdminRole =
      row.role === "manager" || row.role === "staff" ? row.role : "owner";
    const explicit = Array.isArray(row.permissions)
      ? (row.permissions as AdminPermission[])
      : undefined;
    return {
      id: row.id as string,
      tenant_id: row.tenant_id as string,
      full_name: (row.full_name as string) || (row.email as string) || "Team User",
      email: (row.email as string) || "",
      role,
      permissions: normalizeAdminPermissions(role, explicit),
      is_active: row.is_active !== false,
      created_at: (row.created_at as string) || new Date().toISOString(),
    };
  });
}

export async function createStoreUser(
  tenantId: string,
  input: {
    full_name: string;
    email: string;
    password: string;
    role: AdminRole;
    permissions?: AdminPermission[];
  }
): Promise<StoreUserAccount> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!cleanEmail || !input.password || input.password.length < 6) {
    throw new Error("Valid email and password (at least 6 characters) are required.");
  }

  const normalizedPerms = normalizeAdminPermissions(input.role, input.permissions);

  if (hasLiveSupabase()) {
    const supabase = getClient();
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .limit(1)
      .maybeSingle();

    if (existingProfile) {
      throw new Error("A team user with this email already exists in this store.");
    }

    const adminHash = hashCustomerPassword(input.password);
    const { data: createdAuth, error: authErr } = await supabase.auth.admin.createUser({
      email: cleanEmail,
      password: input.password,
      email_confirm: true,
      app_metadata: {
        tenant_id: tenantId,
        role: input.role,
        permissions: normalizedPerms,
        is_active: true,
        admin_password_hash: adminHash,
      },
      user_metadata: { full_name: input.full_name.trim() || cleanEmail },
    });

    let targetUserId = createdAuth?.user?.id || "";
    if (authErr || !targetUserId) {
      const existingAuthUser = await findSupabaseAuthUserByEmail(cleanEmail);
      if (!existingAuthUser) {
        throw new Error(authErr?.message || "Failed to create team user in database.");
      }
      const { data: otherProfile } = await supabase
        .from("profiles")
        .select("tenant_id")
        .eq("id", existingAuthUser.id)
        .maybeSingle();

      if (otherProfile?.tenant_id && otherProfile.tenant_id !== tenantId) {
        throw new Error("This email is already assigned to another store's admin team.");
      }

      const { data: updatedAuth, error: updErr } = await supabase.auth.admin.updateUserById(
        existingAuthUser.id,
        {
          password: input.password,
          email_confirm: true,
          app_metadata: {
            ...(existingAuthUser.app_metadata ?? {}),
            tenant_id: tenantId,
            role: input.role,
            permissions: normalizedPerms,
            is_active: true,
            admin_password_hash: adminHash,
          },
          user_metadata: {
            ...(existingAuthUser.user_metadata ?? {}),
            full_name: input.full_name.trim() || cleanEmail,
          },
        }
      );
      if (updErr || !updatedAuth.user) {
        throw new Error(updErr?.message || "Failed to link existing user to team.");
      }
      targetUserId = updatedAuth.user.id;
    }

    const baseProfileRow = {
      id: targetUserId,
      tenant_id: tenantId,
      full_name: input.full_name.trim() || cleanEmail,
      email: cleanEmail,
      role: input.role,
    };

    const fullUpsert = await supabase
      .from("profiles")
      .upsert({
        ...baseProfileRow,
        permissions: normalizedPerms,
        is_active: true,
      })
      .select("id, tenant_id, full_name, email, role, permissions, is_active, created_at")
      .single();

    let inserted: Record<string, unknown> | null = fullUpsert.data as Record<string, unknown> | null;
    if (fullUpsert.error || !inserted) {
      const fallbackUpsert = await supabase
        .from("profiles")
        .upsert(baseProfileRow)
        .select("id, tenant_id, full_name, email, role, created_at")
        .single();
      if (fallbackUpsert.error || !fallbackUpsert.data) {
        throw new Error(
          fallbackUpsert.error?.message ||
            fullUpsert.error?.message ||
            "Failed to save user profile."
        );
      }
      inserted = fallbackUpsert.data as Record<string, unknown>;
    }

    return {
      id: inserted.id as string,
      tenant_id: inserted.tenant_id as string,
      full_name: inserted.full_name as string,
      email: inserted.email as string,
      role: input.role,
      permissions: normalizeAdminPermissions(
        input.role,
        Array.isArray(inserted.permissions)
          ? (inserted.permissions as AdminPermission[])
          : normalizedPerms
      ),
      is_active: inserted.is_active !== false,
      created_at: (inserted.created_at as string) || new Date().toISOString(),
    };
  }

  const store = ensureStoreUsersInitialized(tenantId);
  const exists = store.storeUsers.some(
    (u) => u.tenant_id === tenantId && u.email.toLowerCase() === cleanEmail
  );
  if (exists) {
    throw new Error("A team user with this email already exists.");
  }

  const record = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    tenant_id: tenantId,
    full_name: input.full_name.trim() || cleanEmail,
    email: cleanEmail,
    password: input.password,
    role: input.role,
    permissions: normalizedPerms,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  store.storeUsers.push(record);
  const { password: _removed, ...safe } = record;
  void _removed;
  return safe;
}

export async function updateStoreUser(
  tenantId: string,
  userId: string,
  patch: {
    full_name?: string;
    role?: AdminRole;
    permissions?: AdminPermission[];
    is_active?: boolean;
    password?: string;
  }
): Promise<StoreUserAccount> {
  if (hasLiveSupabase()) {
    const supabase = getClient();
    const fullFetch = await supabase
      .from("profiles")
      .select("id, tenant_id, full_name, email, role, permissions, is_active, created_at")
      .eq("id", userId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    const existing = fullFetch.error
      ? ((
          await supabase
            .from("profiles")
            .select("id, tenant_id, full_name, email, role, created_at")
            .eq("id", userId)
            .eq("tenant_id", tenantId)
            .maybeSingle()
        ).data as Record<string, unknown> | null)
      : (fullFetch.data as Record<string, unknown> | null);

    if (!existing) {
      throw new Error("Team user not found.");
    }

    const nextRole: AdminRole =
      patch.role ??
      (existing.role === "manager" || existing.role === "staff" ? existing.role : "owner");
    const nextPerms = normalizeAdminPermissions(
      nextRole,
      patch.permissions ??
        (Array.isArray(existing.permissions)
          ? (existing.permissions as AdminPermission[])
          : undefined)
    );

    const basicUpdates: Record<string, unknown> = {
      role: nextRole,
    };
    if (patch.full_name !== undefined) {
      basicUpdates.full_name = patch.full_name.trim() || existing.full_name;
    }
    const fullUpdates: Record<string, unknown> = {
      ...basicUpdates,
      permissions: nextPerms,
    };
    if (patch.is_active !== undefined) {
      fullUpdates.is_active = Boolean(patch.is_active);
    }

    const fullUpd = await supabase
      .from("profiles")
      .update(fullUpdates)
      .eq("id", userId)
      .eq("tenant_id", tenantId)
      .select("id, tenant_id, full_name, email, role, permissions, is_active, created_at")
      .single();

    let saved: Record<string, unknown> | null = fullUpd.data as Record<string, unknown> | null;
    if (fullUpd.error || !saved) {
      const fallbackUpd = await supabase
        .from("profiles")
        .update(basicUpdates)
        .eq("id", userId)
        .eq("tenant_id", tenantId)
        .select("id, tenant_id, full_name, email, role, created_at")
        .single();
      if (fallbackUpd.error || !fallbackUpd.data) {
        throw new Error(
          fallbackUpd.error?.message || fullUpd.error?.message || "Failed to update team user."
        );
      }
      saved = fallbackUpd.data as Record<string, unknown>;
    }

    const { data: userRes } = await supabase.auth.admin.getUserById(userId);
    const nextMeta: Record<string, unknown> = {
      ...(userRes?.user?.app_metadata ?? {}),
      tenant_id: tenantId,
      role: nextRole,
      permissions: nextPerms,
      is_active: patch.is_active !== undefined ? Boolean(patch.is_active) : saved.is_active !== false,
    };
    const authUpdatePayload: {
      password?: string;
      app_metadata: Record<string, unknown>;
    } = { app_metadata: nextMeta };
    if (patch.password && patch.password.trim().length >= 6) {
      const nextPwd = patch.password.trim();
      authUpdatePayload.password = nextPwd;
      nextMeta.admin_password_hash = hashCustomerPassword(nextPwd);
    }
    await supabase.auth.admin.updateUserById(userId, authUpdatePayload);

    return {
      id: saved.id as string,
      tenant_id: saved.tenant_id as string,
      full_name: saved.full_name as string,
      email: saved.email as string,
      role: nextRole,
      permissions: nextPerms,
      is_active:
        patch.is_active !== undefined ? Boolean(patch.is_active) : saved.is_active !== false,
      created_at: (saved.created_at as string) || new Date().toISOString(),
    };
  }

  const store = ensureStoreUsersInitialized(tenantId);
  const target = store.storeUsers.find((u) => u.id === userId && u.tenant_id === tenantId);
  if (!target) {
    throw new Error("Team user not found.");
  }

  if (patch.full_name !== undefined) {
    target.full_name = patch.full_name.trim() || target.full_name;
  }
  if (patch.role !== undefined) {
    target.role = patch.role;
    target.permissions = normalizeAdminPermissions(patch.role, patch.permissions);
  } else if (patch.permissions !== undefined) {
    target.permissions = normalizeAdminPermissions(target.role, patch.permissions);
  }
  if (patch.is_active !== undefined) {
    target.is_active = Boolean(patch.is_active);
  }
  if (patch.password && patch.password.trim().length >= 6) {
    target.password = patch.password.trim();
  }

  const { password: _removed, ...safe } = target;
  void _removed;
  return safe;
}

export async function deleteStoreUser(tenantId: string, userId: string): Promise<void> {
  if (hasLiveSupabase()) {
    const supabase = getClient();
    await supabase.from("profiles").delete().eq("id", userId).eq("tenant_id", tenantId);
    await supabase.auth.admin.deleteUser(userId).catch(() => undefined);
    return;
  }

  const store = ensureStoreUsersInitialized(tenantId);
  const idx = store.storeUsers.findIndex((u) => u.id === userId && u.tenant_id === tenantId);
  if (idx === -1) {
    throw new Error("Team user not found.");
  }
  store.storeUsers.splice(idx, 1);
}

// ============================================================================
// Customer Auth, Orders & Saved Profile
// ============================================================================
function ensureCustomerMap() {
  const store = getDemoStore();
  store.customerCredentials ??= {};
  return store;
}

export function hashCustomerPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyCustomerPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

async function findSupabaseAuthUserByEmail(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const supabase = getClient();
  let page = 1;
  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) return null;
    const match = data.users.find((u) => u.email?.toLowerCase() === cleanEmail);
    if (match) return match;
    if (data.users.length < 200) break;
    page += 1;
  }
  return null;
}

async function syncCustomerAuthCredential(
  tenantId: string,
  email: string,
  password: string,
  fullName: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const passwordHash = hashCustomerPassword(password);
  const supabase = getClient();

  const existingAuthUser = await findSupabaseAuthUserByEmail(cleanEmail);
  if (existingAuthUser) {
    const currentMap =
      (existingAuthUser.app_metadata?.customer_tenants as Record<string, { passwordHash?: string }> | undefined) ??
      {};
    await supabase.auth.admin.updateUserById(existingAuthUser.id, {
      app_metadata: {
        ...(existingAuthUser.app_metadata ?? {}),
        customer_tenants: {
          ...currentMap,
          [tenantId]: { passwordHash },
        },
      },
    });
    return;
  }

  const { error: createErr } = await supabase.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true,
    app_metadata: {
      role: "customer",
      customer_tenants: {
        [tenantId]: { passwordHash },
      },
    },
    user_metadata: {
      full_name: fullName,
    },
  });
  if (createErr) {
    const retryExisting = await findSupabaseAuthUserByEmail(cleanEmail);
    if (retryExisting) {
      const currentMap =
        (retryExisting.app_metadata?.customer_tenants as
          | Record<string, { passwordHash?: string }>
          | undefined) ?? {};
      await supabase.auth.admin.updateUserById(retryExisting.id, {
        app_metadata: {
          ...(retryExisting.app_metadata ?? {}),
          customer_tenants: {
            ...currentMap,
            [tenantId]: { passwordHash },
          },
        },
      });
    }
  }
}

function mapDbCustomerToAccount(row: Record<string, unknown>): CustomerAccount {
  return {
    id: row.id as string,
    tenant_id: row.tenant_id as string,
    full_name: ((row.full_name as string) || (row.email as string) || "").trim(),
    email: ((row.email as string) || "").trim().toLowerCase(),
    phone: (row.phone as string) || "",
    city: (row.city as string) || "",
    country: (row.country as string) || undefined,
    address: (row.address as string) || "",
    avatar_url: (row.avatar_url as string) || null,
    bonus_points: 50,
    redeemed_points: 0,
    created_at: (row.created_at as string) || new Date().toISOString(),
  };
}

export async function authenticateCustomerAccount(
  tenantId: string,
  email: string,
  password: string
): Promise<CustomerAccount> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error("Email and password are required.");
  }

  if (hasLiveSupabase()) {
    const supabase = getClient();
    const { data: dbCust } = await supabase
      .from("customers")
      .select("*")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (!dbCust) {
      throw new Error("No account found for this email. Please sign up or check your credentials.");
    }

    const authUser = await findSupabaseAuthUserByEmail(cleanEmail);
    const tenantCred = (
      authUser?.app_metadata?.customer_tenants as
        | Record<string, { passwordHash?: string }>
        | undefined
    )?.[tenantId];

    if (tenantCred?.passwordHash) {
      if (!verifyCustomerPasswordHash(password, tenantCred.passwordHash)) {
        throw new Error("Invalid email or password.");
      }
      return mapDbCustomerToAccount(dbCust as Record<string, unknown>);
    }

    if (authUser) {
      const authVerifier = createSupabaseAuthVerifierClient();
      const { error: signInErr } = await authVerifier.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (!signInErr) {
        return mapDbCustomerToAccount(dbCust as Record<string, unknown>);
      }
    }

    // Legacy fallback for rows created before password persistence
    const dbPhone = (dbCust.phone as string) || "";
    const matchesDbPhone =
      Boolean(dbPhone) &&
      (password.trim() === dbPhone.trim() ||
        normalizeDigitsForComparison(password) === normalizeDigitsForComparison(dbPhone));

    if (!authUser && (matchesDbPhone || password === "12345678")) {
      return mapDbCustomerToAccount(dbCust as Record<string, unknown>);
    }

    throw new Error("Invalid email or password.");
  }

  const store = ensureCustomerMap();
  const key = `${tenantId}:${cleanEmail}`;
  const existingCred = store.customerCredentials[key];

  if (existingCred) {
    const matchesDirect = existingCred.password === password;
    const matchesQuickPhone =
      Boolean(existingCred.phone) &&
      (password.trim() === existingCred.phone.trim() ||
        normalizeDigitsForComparison(password) ===
          normalizeDigitsForComparison(existingCred.phone));
    if (!matchesDirect && !matchesQuickPhone) {
      throw new Error("Invalid email or password.");
    }
    const { password: _removed, ...account } = existingCred;
    void _removed;
    return account;
  }

  throw new Error("No account found for this email. Please sign up or check your credentials.");
}

export async function authenticateUnifiedAccount(
  tenantId: string,
  email: string,
  password: string
): Promise<
  | {
      kind: "admin";
      admin: {
        userId: string;
        email: string;
        fullName: string;
        role: AdminRole;
        permissions: AdminPermission[];
      };
    }
  | { kind: "customer"; customer: CustomerAccount }
> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error("Email and password are required.");
  }

  const isTeamOrOwnerEmail = await isEmailAdminForTenant(tenantId, cleanEmail);
  if (isTeamOrOwnerEmail) {
    const admin = await authenticateTenantOwner(tenantId, cleanEmail, password);
    return { kind: "admin", admin };
  }

  const customer = await authenticateCustomerAccount(tenantId, cleanEmail, password);
  return { kind: "customer", customer };
}

export async function registerCustomerAccount(
  tenantId: string,
  input: {
    full_name: string;
    email: string;
    password?: string;
    phone?: string;
    city?: string;
    address?: string;
  }
): Promise<CustomerAccount> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (await isEmailAdminForTenant(tenantId, cleanEmail)) {
    throw new Error(
      "This email belongs to a store admin or team account. Please switch to Sign In."
    );
  }
  const rawPhone = input.phone?.trim() || "";
  let cleanPhone = rawPhone;
  if (rawPhone) {
    const parsedPhone = parsePhoneValue(rawPhone);
    const phoneErr = getPhoneValidationError(parsedPhone.country, parsedPhone.national, true);
    if (phoneErr) {
      throw new Error(phoneErr);
    }
    cleanPhone = formatPhoneValue(parsedPhone.country, parsedPhone.national);
  }
  const effectivePassword = input.password?.trim() || cleanPhone || "12345678";
  if (!cleanEmail || !input.full_name.trim() || (!input.password?.trim() && !cleanPhone)) {
    throw new Error("Full name, email, and password or phone number are required.");
  }

  if (hasLiveSupabase()) {
    const supabase = getClient();
    const { data: existingDbCust } = await supabase
      .from("customers")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (existingDbCust) {
      throw new Error("An account with this email already exists. Please sign in.");
    }

    const { data: insertedCust, error: insertErr } = await supabase
      .from("customers")
      .insert({
        tenant_id: tenantId,
        full_name: input.full_name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        city: input.city?.trim() || "",
        address: input.address?.trim() || "",
        orders_count: 0,
        total_spent: 0,
      })
      .select("*")
      .single();

    if (insertErr || !insertedCust) {
      throw new Error(insertErr?.message || "Failed to register customer account.");
    }

    await syncCustomerAuthCredential(tenantId, cleanEmail, effectivePassword, input.full_name.trim());
    return mapDbCustomerToAccount(insertedCust as Record<string, unknown>);
  }

  const store = ensureCustomerMap();
  const key = `${tenantId}:${cleanEmail}`;
  if (store.customerCredentials[key]) {
    throw new Error("An account with this email already exists. Please sign in.");
  }

  const created = {
    id: `cust-${crypto.randomUUID().slice(0, 8)}`,
    tenant_id: tenantId,
    full_name: input.full_name.trim(),
    email: cleanEmail,
    password: effectivePassword,
    phone: cleanPhone,
    city: input.city?.trim() || "",
    address: input.address?.trim() || "",
    bonus_points: 50,
    redeemed_points: 0,
    created_at: new Date().toISOString(),
  };
  store.customerCredentials[key] = created;

  const existingSummary = store.customers.find(
    (c) => c.tenant_id === tenantId && c.email.toLowerCase() === cleanEmail
  );
  if (!existingSummary) {
    store.customers.unshift({
      id: created.id,
      tenant_id: tenantId,
      full_name: created.full_name,
      email: cleanEmail,
      phone: created.phone,
      city: created.city,
      address: created.address,
      orders_count: 0,
      total_spent: 0,
      last_order_at: null,
      created_at: created.created_at,
      updated_at: created.created_at,
    });
  }

  const { password: _removed, ...safe } = created;
  void _removed;
  return safe;
}

export async function hasRegisteredCustomerAccount(tenantId: string, email: string): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return false;
  if (hasLiveSupabase()) {
    const supabase = getClient();
    const { data } = await supabase
      .from("customers")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .maybeSingle();
    return Boolean(data);
  }
  const store = ensureCustomerMap();
  return Boolean(store.customerCredentials[`${tenantId}:${cleanEmail}`]);
}

export async function getCustomerPortalData(
  tenantId: string,
  email: string,
  currency = "PKR"
): Promise<{
  profile: CustomerAccount | null;
  orders: Order[];
  pointsSummary: CustomerPointsSummary;
  refundRequests: RefundRequest[];
  alerts: CustomerAlertItem[];
  rewardsConfig: RewardsConfig;
}> {
  const cleanEmail = email.trim().toLowerCase();
  let profile: CustomerAccount | null = null;
  let orders: Order[] = [];

  if (!hasLiveSupabase()) {
    const store = ensureCustomerMap();
    const cred = store.customerCredentials[`${tenantId}:${cleanEmail}`];
    if (cred) {
      const { password: _removed, ...safe } = cred;
      void _removed;
      profile = safe;
    }
    orders = store.orders
      .filter(
        (o) => o.tenant_id === tenantId && o.customer_email.toLowerCase() === cleanEmail
      )
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  } else {
    const supabase = getClient();
    const [{ data: dbCust }, { data: dbOrders }] = await Promise.all([
      supabase
        .from("customers")
        .select("*")
        .eq("tenant_id", tenantId)
        .ilike("email", cleanEmail)
        .maybeSingle(),
      supabase
        .from("orders")
        .select("*, items:order_items(*)")
        .eq("tenant_id", tenantId)
        .ilike("customer_email", cleanEmail)
        .order("created_at", { ascending: false }),
    ]);

    if (dbCust) {
      profile = mapDbCustomerToAccount(dbCust as Record<string, unknown>);
    }
    orders = (dbOrders ?? []) as Order[];
  }

  const [metaMap, allRefunds, rewardsConfig] = await Promise.all([
    readSystemJsonPage<Record<string, CustomerMetaEntry>>(tenantId, SYSTEM_CUSTOMER_META_SLUG),
    listTenantRefundRequests(tenantId),
    getRewardsConfig(tenantId),
  ]);
  const meta = metaMap?.[cleanEmail] || {};
  if (profile) {
    profile = {
      ...profile,
      avatar_url: meta.avatar_url ?? profile.avatar_url ?? null,
      saved_addresses: Array.isArray(meta.saved_addresses)
        ? meta.saved_addresses
        : profile.saved_addresses ||
          (profile.address
            ? [
                {
                  id: "addr-default",
                  label: "Primary",
                  recipient_name: profile.full_name,
                  phone: profile.phone,
                  city: profile.city,
                  country: profile.country || "Pakistan",
                  address: profile.address,
                  is_default: true,
                },
              ]
            : []),
      read_alert_ids: Array.isArray(meta.read_alert_ids) ? meta.read_alert_ids : [],
    };
  }

  const customerRefunds = allRefunds.filter(
    (r) => r.customer_email.toLowerCase() === cleanEmail
  );

  const readIds = new Set(profile?.read_alert_ids || []);
  const alerts: CustomerAlertItem[] = [];
  for (const order of orders) {
    if (order.status !== "Pending") {
      const alertId = `order-${order.order_number}-${order.status}`;
      if (!readIds.has(alertId)) {
        alerts.push({
          id: alertId,
          title: `Order #${order.order_number} ${order.status}`,
          message: `Your order #${order.order_number} status is now ${order.status}.`,
          created_at: order.updated_at || order.created_at,
          type: "order",
          order_number: order.order_number,
        });
      }
    }
  }
  for (const ref of customerRefunds) {
    const alertId = `refund-${ref.id}-${ref.status}`;
    if (!readIds.has(alertId)) {
      alerts.push({
        id: alertId,
        title: `Refund ${ref.status} (#${ref.order_number})`,
        message: `Refund request for order #${ref.order_number} is ${ref.status}.`,
        created_at: ref.updated_at || ref.created_at,
        type: "refund",
        order_number: ref.order_number,
      });
    }
  }
  alerts.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  const pointsRate = rewardsConfig.is_active ? Math.max(0, rewardsConfig.points_per_100 || 1) : 0;
  const earnedPoints = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((sum, o) => sum + Math.floor((Number(o.total_amount || 0) / 100) * pointsRate), 0);
  const bonusPoints = rewardsConfig.is_active
    ? Number(profile?.bonus_points ?? rewardsConfig.welcome_bonus ?? 0)
    : 0;
  const redeemedFromOrders = orders.reduce(
    (sum, o) => sum + Number(o.rewards_points_redeemed || 0),
    0
  );
  const redeemedPoints = Math.max(Number(profile?.redeemed_points || 0), redeemedFromOrders);
  const availablePoints = rewardsConfig.is_active
    ? Math.max(0, earnedPoints + bonusPoints - redeemedPoints)
    : 0;

  return {
    profile,
    orders,
    refundRequests: customerRefunds,
    alerts,
    rewardsConfig,
    pointsSummary: {
      earnedPoints,
      bonusPoints,
      redeemedPoints,
      availablePoints,
      pointValue: rewardsConfig.point_value || getRewardPointValue(currency),
    },
  };
}

export async function updateCustomerPortalProfile(
  tenantId: string,
  email: string,
  patch: {
    full_name?: string;
    phone?: string;
    city?: string;
    country?: string;
    address?: string;
    avatar_url?: string | null;
    saved_addresses?: CustomerSavedAddress[];
  }
): Promise<CustomerAccount> {
  const cleanEmail = email.trim().toLowerCase();

  if (patch.avatar_url !== undefined || patch.saved_addresses !== undefined) {
    await updateCustomerMeta(tenantId, cleanEmail, {
      ...(patch.avatar_url !== undefined ? { avatar_url: patch.avatar_url } : {}),
      ...(patch.saved_addresses !== undefined ? { saved_addresses: patch.saved_addresses } : {}),
    });
  }

  if (hasLiveSupabase()) {
    const supabase = getClient();
    const { data: existing } = await supabase
      .from("customers")
      .select("*")
      .eq("tenant_id", tenantId)
      .ilike("email", cleanEmail)
      .maybeSingle();

    if (!existing) {
      throw new Error("Customer profile not found.");
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.full_name !== undefined && patch.full_name.trim()) {
      updates.full_name = patch.full_name.trim();
    }
    if (patch.phone !== undefined) updates.phone = patch.phone.trim();
    if (patch.city !== undefined) updates.city = patch.city.trim();
    if (patch.address !== undefined) updates.address = patch.address.trim();

    const { data: saved, error } = await supabase
      .from("customers")
      .update(updates)
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error || !saved) {
      throw new Error(error?.message || "Failed to update customer profile.");
    }
    const mapped = mapDbCustomerToAccount(saved as Record<string, unknown>);
    const metaMap = await readSystemJsonPage<Record<string, CustomerMetaEntry>>(
      tenantId,
      SYSTEM_CUSTOMER_META_SLUG
    );
    const meta = metaMap?.[cleanEmail] || {};
    return {
      ...mapped,
      avatar_url: meta.avatar_url ?? mapped.avatar_url ?? null,
      saved_addresses: meta.saved_addresses ?? mapped.saved_addresses ?? [],
      read_alert_ids: meta.read_alert_ids ?? [],
    };
  }

  const store = ensureCustomerMap();
  const key = `${tenantId}:${cleanEmail}`;
  const cred = store.customerCredentials[key];
  if (!cred) {
    throw new Error("Customer profile not found.");
  }

  if (patch.full_name !== undefined && patch.full_name.trim()) {
    cred.full_name = patch.full_name.trim();
  }
  if (patch.phone !== undefined) cred.phone = patch.phone.trim();
  if (patch.city !== undefined) cred.city = patch.city.trim();
  if (patch.country !== undefined) cred.country = patch.country.trim();
  if (patch.address !== undefined) cred.address = patch.address.trim();
  if (patch.avatar_url !== undefined) cred.avatar_url = patch.avatar_url?.trim() || null;
  if (patch.saved_addresses !== undefined) cred.saved_addresses = patch.saved_addresses;

  const custSummary = store.customers.find(
    (c) => c.tenant_id === tenantId && c.email.toLowerCase() === cleanEmail
  );
  if (custSummary) {
    custSummary.full_name = cred.full_name;
    custSummary.phone = cred.phone;
    custSummary.city = cred.city;
    custSummary.address = cred.address;
    custSummary.updated_at = new Date().toISOString();
  }

  const { password: _removed, ...safe } = cred;
  void _removed;
  return safe;
}

export async function listTenantCustomers(opts: {
  tenantId: string;
  page?: number;
  limit?: number;
  q?: string;
  source?: "all" | "signup" | "checkout";
}): Promise<
  PaginatedResult<Customer> & {
    stats: { totalCustomers: number; signupOnlyCount: number; checkoutCount: number };
  }
> {
  const { page, limit, from, to } = normalizePagination(opts.page, opts.limit, 20);
  const q = (opts.q || "").trim().toLowerCase();
  const source = opts.source || "all";

  if (!hasLiveSupabase()) {
    const all = getDemoStore().customers.filter((c) => c.tenant_id === opts.tenantId);
    const stats = {
      totalCustomers: all.length,
      signupOnlyCount: all.filter((c) => Number(c.orders_count || 0) === 0).length,
      checkoutCount: all.filter((c) => Number(c.orders_count || 0) > 0).length,
    };

    const filtered = all
      .filter((c) => {
        if (source === "signup" && Number(c.orders_count || 0) > 0) return false;
        if (source === "checkout" && Number(c.orders_count || 0) === 0) return false;
        if (!q) return true;
        return (
          c.full_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

    return {
      items: filtered.slice(from, to + 1),
      total: filtered.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
      stats,
    };
  }

  const supabase = getClient();
  const { data: allRows } = await supabase
    .from("customers")
    .select("*")
    .eq("tenant_id", opts.tenantId)
    .order("created_at", { ascending: false });

  const all = ((allRows as Customer[]) ?? []).map((c) => ({
    ...c,
    orders_count: Number(c.orders_count || 0),
    total_spent: Number(c.total_spent || 0),
  }));

  const stats = {
    totalCustomers: all.length,
    signupOnlyCount: all.filter((c) => c.orders_count === 0).length,
    checkoutCount: all.filter((c) => c.orders_count > 0).length,
  };

  const filtered = all.filter((c) => {
    if (source === "signup" && c.orders_count > 0) return false;
    if (source === "checkout" && c.orders_count === 0) return false;
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q) ||
      (c.city || "").toLowerCase().includes(q)
    );
  });

  return {
    items: filtered.slice(from, to + 1),
    total: filtered.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    stats,
  };
}

// ============================================================================
// Customer Meta (Avatar, Saved Addresses, Read Alerts), Rewards & Refunds
// ============================================================================
interface CustomerMetaEntry {
  avatar_url?: string | null;
  saved_addresses?: CustomerSavedAddress[];
  read_alert_ids?: string[];
}

async function updateCustomerMeta(
  tenantId: string,
  email: string,
  patch: Partial<CustomerMetaEntry>
): Promise<CustomerMetaEntry> {
  const cleanEmail = email.trim().toLowerCase();
  const existingMap =
    (await readSystemJsonPage<Record<string, CustomerMetaEntry>>(
      tenantId,
      SYSTEM_CUSTOMER_META_SLUG
    )) || {};
  const current = existingMap[cleanEmail] || {};
  const next: CustomerMetaEntry = {
    ...current,
    ...patch,
  };
  existingMap[cleanEmail] = next;
  await writeSystemJsonPage(tenantId, SYSTEM_CUSTOMER_META_SLUG, "Customer Meta", existingMap);
  return next;
}

export async function markCustomerAlertsRead(
  tenantId: string,
  email: string,
  alertIds: string[]
): Promise<string[]> {
  const cleanEmail = email.trim().toLowerCase();
  const existingMap =
    (await readSystemJsonPage<Record<string, CustomerMetaEntry>>(
      tenantId,
      SYSTEM_CUSTOMER_META_SLUG
    )) || {};
  const current = existingMap[cleanEmail] || {};
  const merged = Array.from(new Set([...(current.read_alert_ids || []), ...alertIds]));
  existingMap[cleanEmail] = { ...current, read_alert_ids: merged };
  await writeSystemJsonPage(tenantId, SYSTEM_CUSTOMER_META_SLUG, "Customer Meta", existingMap);
  return merged;
}

export async function getRewardsConfig(tenantId: string): Promise<RewardsConfig> {
  const stored = await readSystemJsonPage<RewardsConfig>(tenantId, SYSTEM_REWARDS_CONFIG_SLUG);
  if (!stored) return DEFAULT_REWARDS_CONFIG;
  return {
    ...DEFAULT_REWARDS_CONFIG,
    ...stored,
    policies: Array.isArray(stored.policies) ? stored.policies : DEFAULT_REWARDS_CONFIG.policies,
    tiers: Array.isArray(stored.tiers) && stored.tiers.length > 0 ? stored.tiers : DEFAULT_REWARDS_CONFIG.tiers,
  };
}

export async function updateRewardsConfig(
  tenantId: string,
  config: RewardsConfig
): Promise<RewardsConfig> {
  await writeSystemJsonPage(tenantId, SYSTEM_REWARDS_CONFIG_SLUG, "Rewards Configuration", config);
  invalidateTenantReadCaches(tenantId);
  return config;
}

export async function listTenantRefundRequests(tenantId: string): Promise<RefundRequest[]> {
  const stored = await readSystemJsonPage<RefundRequest[]>(tenantId, SYSTEM_REFUND_REQUESTS_SLUG);
  if (Array.isArray(stored)) {
    return stored;
  }
  return [];
}

export async function createOrUpdateTenantRefundRequest(
  tenantId: string,
  payload:
    | { action: "create"; data: Omit<RefundRequest, "id" | "tenant_id" | "created_at" | "updated_at"> }
    | { action: "update"; id: string; status: RefundStatus; notes?: string | null }
): Promise<RefundRequest> {
  const list = await listTenantRefundRequests(tenantId);
  const now = new Date().toISOString();

  if (payload.action === "create") {
    const created: RefundRequest = {
      id: `ref-${Date.now()}`,
      tenant_id: tenantId,
      ...payload.data,
      created_at: now,
      updated_at: now,
    };
    const next = [created, ...list];
    await writeSystemJsonPage(tenantId, SYSTEM_REFUND_REQUESTS_SLUG, "Refund Requests", next);
    return created;
  }

  const idx = list.findIndex((r) => r.id === payload.id);
  if (idx === -1) {
    throw new Error("Refund request not found.");
  }
  const updated: RefundRequest = {
    ...list[idx],
    status: payload.status,
    notes: payload.notes !== undefined ? payload.notes : list[idx].notes,
    updated_at: now,
  };
  const next = [...list];
  next[idx] = updated;
  await writeSystemJsonPage(tenantId, SYSTEM_REFUND_REQUESTS_SLUG, "Refund Requests", next);
  return updated;
}

export async function deleteTenantRefundRequest(tenantId: string, id: string): Promise<void> {
  const list = await listTenantRefundRequests(tenantId);
  const next = list.filter((r) => r.id !== id);
  await writeSystemJsonPage(tenantId, SYSTEM_REFUND_REQUESTS_SLUG, "Refund Requests", next);
}

export async function submitCustomerRefundRequest(
  tenantId: string,
  email: string,
  input: { order_number: string; reason: string }
): Promise<RefundRequest> {
  const portal = await getCustomerPortalData(tenantId, email);
  const cleanOrderNum = input.order_number.trim();
  const order = portal.orders.find(
    (o) => o.order_number.toLowerCase() === cleanOrderNum.toLowerCase()
  );
  if (!order) {
    throw new Error("Order not found in your account.");
  }
  if (order.status === "Pending") {
    throw new Error(
      "Refund requests are only available after the store updates your order status."
    );
  }
  const existing = portal.refundRequests.find(
    (r) => r.order_number.toLowerCase() === order.order_number.toLowerCase() && r.status !== "Rejected"
  );
  if (existing) {
    throw new Error(`A refund request for order #${order.order_number} is already ${existing.status}.`);
  }

  return createOrUpdateTenantRefundRequest(tenantId, {
    action: "create",
    data: {
      order_number: order.order_number,
      customer_name: portal.profile?.full_name || order.customer_name,
      customer_email: email.trim().toLowerCase(),
      customer_phone: portal.profile?.phone || order.customer_phone || "",
      reason: input.reason.trim() || "Customer requested refund",
      amount: Number(order.total_amount || 0),
      status: "Pending",
      notes: `Submitted by customer for ${order.status} order`,
    },
  });
}
