import Link from "next/link";
import { Check, Flower2, Leaf, Sparkles, Truck } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { HeroProductSlider } from "@/components/storefront/HeroProductSlider";
import { FaqAccordion } from "@/components/storefront/FaqAccordion";
import { ContactFormSection, InquiryFormSection } from "@/components/storefront/ContactFormSection";
import { TestimonialsSection } from "@/components/storefront/TestimonialsSection";
import { formatCurrency } from "@/lib/utils";
import type {
  FeatureHighlightItem,
  PageBlock,
  Product,
  Tenant,
  TenantThemeSettings,
  Testimonial,
  TextFieldStyle,
} from "@/types/store";

function getTextFieldClasses(
  style: TextFieldStyle | undefined,
  defaults: { size: string; weight: string; align?: string }
): string {
  const sizeMap: Record<NonNullable<TextFieldStyle["size"]>, string> = {
    sm: "text-xs sm:text-sm",
    base: "text-sm sm:text-base",
    lg: "text-lg sm:text-xl",
    xl: "text-2xl sm:text-4xl",
  };
  const alignMap: Record<NonNullable<TextFieldStyle["align"]>, string> = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };
  const sizeCls = style?.size ? sizeMap[style.size] : defaults.size;
  const weightCls =
    style?.bold === true ? "font-bold" : style?.bold === false ? "font-normal" : defaults.weight;
  const alignCls = style?.align ? alignMap[style.align] : defaults.align || "";
  return `${sizeCls} ${weightCls} ${alignCls}`.trim();
}

export function normalizeHomeBlocks(blocks: PageBlock[]): PageBlock[] {
  const withoutFixedEditorial = blocks.filter((block) => block.type !== "editorial_cards");
  const heroes = withoutFixedEditorial.filter((block) => block.type === "hero_banner");
  const productGrids = withoutFixedEditorial.filter((block) => block.type === "product_grid");
  const rest = withoutFixedEditorial.filter(
    (block) => block.type !== "hero_banner" && block.type !== "product_grid"
  );

  if (productGrids.length === 0) {
    return [
      ...heroes,
      {
        id: "default-grid",
        type: "product_grid",
        data: {
          title: "Featured Products",
          subtitle: "Top picks & exclusive savings ready to order",
          limit: 8,
          onlyFeatured: false,
        },
      },
      ...rest,
    ];
  }

  return [...heroes, ...productGrids, ...rest];
}

function renderPromiseIcon(icon: FeatureHighlightItem["icon"], primary: string, accent: string) {
  if (icon === "natural") return <Leaf className="h-7 w-7 stroke-[1.5]" style={{ color: accent }} />;
  if (icon === "botanical") return <Sparkles className="h-7 w-7 stroke-[1.5]" style={{ color: accent }} />;
  if (icon === "cruelty_free") return <Flower2 className="h-7 w-7 stroke-[1.5]" style={{ color: primary }} />;
  if (icon === "shipping") return <Truck className="h-7 w-7 stroke-[1.5]" style={{ color: primary }} />;
  return <Check className="h-6 w-6 stroke-[1.75]" style={{ color: primary }} />;
}

export function PageBlockRenderer({
  blocks,
  products,
  tenant,
  theme,
  basePath,
  locked,
  testimonials = [],
  isHomePage = false,
  pageSlug = "",
}: {
  blocks: PageBlock[];
  products: Product[];
  tenant: Tenant;
  theme?: TenantThemeSettings | null;
  basePath: string;
  locked: boolean;
  testimonials?: Testimonial[];
  isHomePage?: boolean;
  pageSlug?: string;
}) {
  const primaryColor = theme?.theme_color || tenant.theme_color || "#1d4332";
  const accentColor = theme?.accent_color || tenant.accent_color || "#c5a869";
  const pageBg = theme?.background_color || "#f6f2ea";
  const cardSurfaceBg = `color-mix(in srgb, ${pageBg} 72%, white)`;
  const hasFeatureHighlights = blocks.some((b) => b.type === "feature_highlights");
  const isAboutPage = pageSlug.toLowerCase() === "about";
  const activePromo = theme?.promo_codes?.find((p) => p.is_active);
  const promoHint = activePromo
    ? activePromo.discount_type === "percent"
      ? `Extra ${activePromo.discount_value}% Off • Code: ${activePromo.code}`
      : `Extra ${formatCurrency(activePromo.discount_value, tenant.currency)} Off • Code: ${activePromo.code}`
    : null;

  return (
    <div>
      {blocks.map((block) => {
        if (block.type === "hero_banner") {
          const href = block.data.ctaHref?.startsWith("/")
            ? `${basePath}${block.data.ctaHref}`
            : block.data.ctaHref || `${basePath}/shop`;
          const ctaText = block.data.ctaLabel?.trim() || "";
          const showMedia = !isAboutPage && (isHomePage || Boolean(block.data.videoUrl || block.data.imageUrl));

          return (
            <section
              key={block.id}
              className="border-b"
              style={{ backgroundColor: "#e9e3d8", borderColor: "#dfd7c6" }}
            >
              <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-10 md:grid-cols-12 md:py-14">
                <div className={showMedia ? "md:col-span-6" : "md:col-span-12"}>
                  {block.data.badge && (
                    <p
                      className={`tracking-[0.2em] uppercase ${getTextFieldClasses(
                        block.data.fieldStyles?.badge,
                        { size: "text-xs", weight: "font-semibold" }
                      )}`}
                      style={{ color: accentColor }}
                    >
                      {block.data.badge}
                    </p>
                  )}
                  <h1
                    className={`mt-2 leading-[1.15] tracking-tight uppercase ${getTextFieldClasses(
                      block.data.fieldStyles?.headline,
                      { size: "text-2xl sm:text-4xl lg:text-5xl", weight: "font-semibold" }
                    )}`}
                    style={{ color: primaryColor }}
                  >
                    {block.data.headline}
                  </h1>
                  {block.data.subheadline && (
                    <p
                      className={`mt-3 tracking-widest uppercase text-[#3f4a42] sm:mt-4 ${getTextFieldClasses(
                        block.data.fieldStyles?.subheadline,
                        { size: "text-xs sm:text-sm", weight: "font-medium" }
                      )}`}
                    >
                      {block.data.subheadline}
                    </p>
                  )}
                  {block.data.shortDescription && (
                    <p
                      className={`mt-2 text-slate-700 ${getTextFieldClasses(
                        block.data.fieldStyles?.shortDescription,
                        { size: "text-xs sm:text-sm", weight: "font-medium" }
                      )}`}
                    >
                      {block.data.shortDescription}
                    </p>
                  )}
                  {block.data.description && (
                    <p
                      className={`mt-1.5 whitespace-pre-line leading-relaxed text-slate-600 ${getTextFieldClasses(
                        block.data.fieldStyles?.description,
                        { size: "text-xs sm:text-sm", weight: "font-normal" }
                      )}`}
                    >
                      {block.data.description}
                    </p>
                  )}
                  {ctaText && (
                    <div className="mt-6 flex flex-wrap gap-3 sm:mt-7">
                      <Link
                        href={href}
                        style={{ backgroundColor: primaryColor }}
                        className="inline-flex w-full items-center justify-center rounded-lg px-6 py-3 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90 sm:w-auto"
                      >
                        {ctaText}
                      </Link>
                    </div>
                  )}
                </div>

                {showMedia && (
                  <div className="md:col-span-6">
                    {block.data.videoUrl ? (
                      <div className="relative overflow-hidden rounded-2xl bg-[#f6f2ea] shadow-sm">
                        <video
                          src={block.data.videoUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                    ) : isHomePage ? (
                      <HeroProductSlider
                        products={products}
                        basePath={basePath}
                        fallbackImageUrl={block.data.imageUrl}
                        fallbackAlt={block.data.headline}
                      />
                    ) : (
                      <div className="overflow-hidden rounded-2xl bg-[#f6f2ea] shadow-sm">
                        <img
                          src={block.data.imageUrl}
                          alt={block.data.headline}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (block.type === "editorial_cards") {
          return (
            <section key={block.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              {block.data.title && (
                <h2
                  className="font-editorial mb-6 text-center text-xl tracking-[0.14em] uppercase"
                  style={{ color: primaryColor }}
                >
                  {block.data.title}
                </h2>
              )}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
                {block.data.items.map((card, idx) => {
                  const cardHref = card.ctaHref.startsWith("/")
                    ? `${basePath}${card.ctaHref}`
                    : card.ctaHref;
                  return (
                    <div
                      key={idx}
                      className="flex flex-col rounded-2xl border bg-white p-3 shadow-xs transition hover:shadow-md"
                      style={{ borderColor: accentColor }}
                    >
                      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#f2ece0]">
                        <img
                          src={card.imageUrl}
                          alt={card.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition duration-300 hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-1 flex-col items-center px-3 pb-3 pt-4 text-center">
                        <h3 className="text-base font-semibold tracking-wide uppercase text-slate-900">
                          {card.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {card.description}
                        </p>
                        <Link
                          href={cardHref}
                          style={{ backgroundColor: primaryColor }}
                          className="mt-4 inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-xs font-semibold tracking-wider uppercase text-white transition hover:opacity-90"
                        >
                          {card.ctaLabel || "View Product"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        if (block.type === "feature_highlights") {
          return (
            <div key={block.id}>
              <section
                className="border-y py-10"
                style={{ borderColor: "#e6decb", backgroundColor: cardSurfaceBg }}
              >
                <div className="mx-auto max-w-5xl px-4 sm:px-6">
                  <h2
                    className={`tracking-[0.16em] uppercase ${getTextFieldClasses(
                      block.data.fieldStyles?.title,
                      { size: "text-lg", weight: "font-medium", align: "text-center" }
                    )}`}
                    style={{ color: primaryColor }}
                  >
                    {block.data.title}
                  </h2>
                  <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 sm:gap-8">
                    {block.data.items.map((item, idx) => (
                      <div key={idx} className="flex flex-col items-center text-center">
                        <div className="flex h-14 w-14 items-center justify-center">
                          {item.iconUrl ? (
                            <img
                              src={item.iconUrl}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-12 object-contain"
                            />
                          ) : (
                            renderPromiseIcon(item.icon, primaryColor, accentColor)
                          )}
                        </div>
                        <h3 className="mt-3 text-xs font-semibold tracking-[0.14em] uppercase text-slate-800">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-slate-500">
                            {item.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
              <TestimonialsSection
                tenantId={tenant.id}
                initialTestimonials={testimonials}
                primaryColor={primaryColor}
                accentColor={accentColor}
              />
            </div>
          );
        }

        if (block.type === "product_grid") {
          let filtered = products.filter((p) => p.is_active);
          if (block.data.onlyFeatured) {
            const featuredOnly = filtered.filter((p) => p.is_featured);
            if (featuredOnly.length > 0) {
              filtered = featuredOnly;
            }
          }
          if (block.data.categoryFilter) {
            filtered = filtered.filter(
              (p) => p.category.toLowerCase() === block.data.categoryFilter?.toLowerCase()
            );
          }
          const sorted = [...filtered].sort(
            (a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured))
          );
          const visible = sorted.slice(0, block.data.limit || 8);

          return (
            <section id="catalog" key={block.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
              <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
                <div>
                  <h2
                    className={`font-editorial tracking-wide uppercase ${getTextFieldClasses(
                      block.data.fieldStyles?.title,
                      { size: "text-xl", weight: "font-bold" }
                    )}`}
                    style={{ color: primaryColor }}
                  >
                    {block.data.title}
                  </h2>
                  {block.data.subtitle && (
                    <p
                      className={`mt-0.5 text-slate-500 ${getTextFieldClasses(
                        block.data.fieldStyles?.subtitle,
                        { size: "text-xs", weight: "font-normal" }
                      )}`}
                    >
                      {block.data.subtitle}
                    </p>
                  )}
                </div>
                <Link
                  href={`${basePath}/shop`}
                  className="text-[11px] font-semibold tracking-[0.14em] uppercase hover:underline"
                  style={{ color: primaryColor }}
                >
                  Browse Full Catalog →
                </Link>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {visible.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={tenant.currency}
                    basePath={basePath}
                    disabled={locked}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                    promoHint={promoHint}
                  />
                ))}
              </div>
            </section>
          );
        }

        if (block.type === "rich_text") {
          return (
            <section key={block.id} className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
              <div
                className="rounded-2xl border p-7 shadow-xs"
                style={{ borderColor: accentColor, backgroundColor: cardSurfaceBg }}
              >
                <h2
                  className={`font-editorial tracking-wide ${getTextFieldClasses(
                    block.data.fieldStyles?.title,
                    { size: "text-xl", weight: "font-bold" }
                  )}`}
                  style={{ color: primaryColor }}
                >
                  {block.data.title}
                </h2>
                <p
                  className={`mt-3 whitespace-pre-line leading-relaxed text-slate-600 ${getTextFieldClasses(
                    block.data.fieldStyles?.body,
                    { size: "text-sm", weight: "font-normal" }
                  )}`}
                >
                  {block.data.body}
                </p>
              </div>
            </section>
          );
        }

        if (block.type === "faq") {
          return (
            <FaqAccordion
              key={block.id}
              title={block.data.title}
              items={block.data.items}
              primaryColor={primaryColor}
            />
          );
        }

        if (block.type === "contact_form") {
          return (
            <ContactFormSection
              key={block.id}
              data={block.data}
              primaryColor={primaryColor}
              accentColor={accentColor}
              theme={theme}
            />
          );
        }

        if (block.type === "inquiry_form") {
          return (
            <InquiryFormSection
              key={block.id}
              data={block.data}
              primaryColor={primaryColor}
            />
          );
        }

        return null;
      })}
      {isHomePage && !hasFeatureHighlights && (
        <TestimonialsSection
          tenantId={tenant.id}
          initialTestimonials={testimonials}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      )}
    </div>
  );
}
