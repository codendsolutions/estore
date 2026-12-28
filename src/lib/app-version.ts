export interface MajorReleaseEntry {
  /** Year.Month prefix in YY.MM format (e.g. "26.12") */
  yyMm: string;
  /** Unique feature-area identifier: repeated changes/fixes on the same key do not bump Count */
  featureKey: string;
  date: string;
  summary: string;
}

/**
 * Major feature milestones grouped by YY.MM.
 * Only distinct major feature additions increment Count within a given YY.MM month.
 * Bug fixes, UI polish, or follow-up tweaks in an existing featureKey keep Count unchanged.
 */
export const MAJOR_RELEASES: MajorReleaseEntry[] = [
  {
    yyMm: "26.12",
    featureKey: "custom-domain-storefront-auth",
    date: "2026-12-04",
    summary: "Direct custom-domain storefront routing & auto-resolved tenant admin login",
  },
  {
    yyMm: "26.12",
    featureKey: "customer-portal-and-leads",
    date: "2026-12-04",
    summary: "Customer signup/checkout account persistence & Admin customer signups tracking",
  },
  {
    yyMm: "26.12",
    featureKey: "dms-admin-ui-and-exports",
    date: "2026-12-04",
    summary: "DMS Admin design system, CSV exports, printable invoices & quick stock controls",
  },
  {
    yyMm: "26.12",
    featureKey: "home-layout-and-product-cards",
    date: "2026-12-07",
    summary: "Hero & Featured Products home ordering + enriched ProductCard offers & stock badges",
  },
  {
    yyMm: "26.12",
    featureKey: "testimonials-and-realtime-sync",
    date: "2026-12-07",
    summary: "Admin-curated Growth & Brand customer testimonials & live panel sync",
  },
  {
    yyMm: "26.12",
    featureKey: "product-before-after-and-dynamic-socials",
    date: "2026-12-16",
    summary:
      "Product auto-slider, Short/Long descriptions + Before & After Effect, dynamic social links & origin caching",
  },
  {
    yyMm: "26.12",
    featureKey: "admin-sidebar-support-profile-and-recycle-bin",
    date: "2026-12-29",
    summary:
      "Reorganized Brand & Growth / Supports sidebar, WhatsApp inquiries reply, header profile photo editor & persistent recycle bin",
  },
];

export function computeMajorVersion(releases: MajorReleaseEntry[] = MAJOR_RELEASES): string {
  if (releases.length === 0) {
    const now = new Date();
    const yy = String(now.getUTCFullYear()).slice(-2);
    const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
    return `${yy}.${mm}.1`;
  }

  const latestYyMm = releases[releases.length - 1].yyMm;
  const distinctFeaturesInMonth = new Set<string>();
  for (const entry of releases) {
    if (entry.yyMm === latestYyMm && entry.featureKey.trim()) {
      distinctFeaturesInMonth.add(entry.featureKey.trim().toLowerCase());
    }
  }

  const count = Math.max(1, distinctFeaturesInMonth.size);
  return `${latestYyMm}.${count}`;
}

export const APP_VERSION = computeMajorVersion();
