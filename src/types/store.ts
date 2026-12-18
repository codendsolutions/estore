export type SubscriptionPlan = "Starter" | "Growth" | "Pro";
export type SubscriptionStatus = "active" | "trial" | "expired";
export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";
export type PaymentMethod = "cod" | "card" | "bank";

export interface DomainVerificationRecord {
  type?: string;
  domain?: string;
  value?: string;
  reason?: string;
}

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  logo_url: string | null;
  theme_color: string;
  accent_color: string;
  currency: string;
  support_email: string;
  support_phone: string;
  address: string;
  subdomain: string | null;
  custom_domain: string | null;
  root_domain?: string | null;
  custom_domain_verified: boolean;
  domain_verified?: boolean;
  domain_verification_json?: Record<string, unknown>;
  monthly_fee: number;
  is_suspended: boolean;
  subscription_plan: SubscriptionPlan;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourierShippingRule {
  id: string;
  city: string;
  courier_name: string;
  fee: number;
  estimated_days?: string;
  is_active: boolean;
}

export interface PromoCodeRule {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_subtotal?: number;
  is_active: boolean;
}

export type SocialPlatform =
  | "facebook"
  | "instagram"
  | "twitter"
  | "youtube"
  | "tiktok"
  | "linkedin"
  | "pinterest"
  | "snapchat"
  | "threads"
  | "whatsapp"
  | "website";

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  url: string;
}

export interface TenantThemeSettings {
  id: string;
  tenant_id: string;
  theme_color: string;
  accent_color: string;
  background_color: string;
  font_family: string;
  announcement_bar: string;
  header_style: "clean" | "centered" | "minimal";
  footer_text: string;
  logo_url: string | null;
  whatsapp_number?: string | null;
  twitter_url?: string | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  social_links?: SocialLinkItem[];
  shipping_rules?: CourierShippingRule[];
  promo_codes?: PromoCodeRule[];
  product_card_style?: ProductCardStyle;
  rewards_config?: RewardsConfig;
  created_at: string;
  updated_at: string;
}

export type ProductCardStyle = "classic" | "rounded" | "minimal" | "elevated";

export interface RewardsPolicyItem {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
}

export interface RewardsTierRule {
  tier: "Silver" | "Gold" | "Platinum";
  min_orders: number;
  points_multiplier: number;
  perk: string;
}

export interface RewardsConfig {
  is_active: boolean;
  points_per_100: number;
  welcome_bonus: number;
  point_value: number;
  policies: RewardsPolicyItem[];
  tiers: RewardsTierRule[];
}

export interface CustomerSavedAddress {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  city: string;
  country?: string;
  address: string;
  is_default?: boolean;
}

export interface CustomerAlertItem {
  id: string;
  title: string;
  message: string;
  created_at: string;
  type: "order" | "refund" | "reward";
  order_number?: string;
}

export type PageBlockType =
  | "hero_banner"
  | "editorial_cards"
  | "product_grid"
  | "feature_highlights"
  | "rich_text"
  | "faq"
  | "contact_form"
  | "inquiry_form";

export interface EditorialCardItem {
  title: string;
  description: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface EditorialCardsBlockData {
  title?: string;
  items: EditorialCardItem[];
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface HeroBannerBlockData {
  badge?: string;
  headline: string;
  subheadline: string;
  shortDescription?: string;
  description?: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  videoUrl?: string;
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface ProductGridBlockData {
  title: string;
  subtitle?: string;
  limit: number;
  onlyFeatured?: boolean;
  categoryFilter?: string;
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface FeatureHighlightItem {
  title: string;
  description?: string;
  icon?: "natural" | "botanical" | "cruelty_free" | "shipping" | "check";
  iconUrl?: string;
}

export interface FeatureHighlightsBlockData {
  title: string;
  items: FeatureHighlightItem[];
  iconSize?: "sm" | "md" | "lg";
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface RichTextBlockData {
  title: string;
  body: string;
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqBlockData {
  title: string;
  items: FaqItem[];
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface ContactFormBlockData {
  showInfo?: boolean;
  showForm?: boolean;
  heading: string;
  subheading?: string;
  description?: string;
  address?: string;
  addressIconUrl?: string;
  phone?: string;
  phoneIconUrl?: string;
  email?: string;
  emailIconUrl?: string;
  iconSize?: "sm" | "md" | "lg";
  mapEmbedUrl?: string;
  formHeading?: string;
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export interface InquiryFormBlockData {
  formHeading: string;
  nameLabel?: string;
  emailLabel?: string;
  subjectLabel?: string;
  messageLabel?: string;
  submitLabel?: string;
  bgColor?: string;
  extraLines?: ExtraTextLine[];
  fieldStyles?: Record<string, TextFieldStyle>;
}

export type PageBlock =
  | { id: string; type: "hero_banner"; data: HeroBannerBlockData }
  | { id: string; type: "editorial_cards"; data: EditorialCardsBlockData }
  | { id: string; type: "product_grid"; data: ProductGridBlockData }
  | { id: string; type: "feature_highlights"; data: FeatureHighlightsBlockData }
  | { id: string; type: "rich_text"; data: RichTextBlockData }
  | { id: string; type: "faq"; data: FaqBlockData }
  | { id: string; type: "contact_form"; data: ContactFormBlockData }
  | { id: string; type: "inquiry_form"; data: InquiryFormBlockData };

export interface StorePage {
  id: string;
  tenant_id: string;
  slug: string;
  title: string;
  is_published: boolean;
  seo_title: string | null;
  seo_description: string | null;
  blocks: PageBlock[];
  created_at: string;
  updated_at: string;
}

export interface TextFieldStyle {
  size?: "sm" | "base" | "lg" | "xl";
  bold?: boolean;
  italic?: boolean;
  fontFamily?: "default" | "sans" | "serif" | "mono";
  align?: "left" | "center" | "right";
}

export interface ExtraTextLine {
  id: string;
  text: string;
  style?: TextFieldStyle;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  stock: number;
  priceDelta: number;
  quantity?: number;
}

export interface Product {
  id: string;
  tenant_id: string;
  title: string;
  slug: string;
  sku: string;
  category: string;
  description: string;
  short_description?: string;
  long_description?: string;
  before_after_image_url?: string | null;
  price: number;
  compare_at_price: number | null;
  cost_price: number;
  stock: number;
  image_url: string;
  images?: string[];
  tags?: string[];
  variants: ProductVariant[];
  is_active: boolean;
  is_featured: boolean;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  tenant_id: string;
  order_id: string;
  product_id: string | null;
  product_title: string;
  sku: string;
  variant_name: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  line_total: number;
  image_url: string | null;
}

export interface Order {
  id: string;
  tenant_id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  postal_code: string;
  payment_method: PaymentMethod;
  status: OrderStatus;
  tracking_number?: string | null;
  tracking_enabled?: boolean;
  subtotal: number;
  discount_amount?: number;
  promo_code?: string | null;
  rewards_points_redeemed?: number;
  rewards_discount?: number;
  rewards_points_earned?: number;
  shipping_fee: number;
  courier_company?: string | null;
  total_amount: number;
  total_cost: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Customer {
  id: string;
  tenant_id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  country?: string;
  address: string;
  orders_count: number;
  total_spent: number;
  last_order_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdSpend {
  id: string;
  tenant_id: string;
  spend_date: string;
  channel: string;
  campaign_name: string;
  amount: number;
  notes: string | null;
  created_at: string;
}

export type MarketingExpense = AdSpend;

export interface SubscriptionRecord {
  id: string;
  tenant_id: string;
  plan: SubscriptionPlan;
  monthly_fee: number;
  status: SubscriptionStatus | "suspended";
  starts_at: string;
  expires_at: string;
  notes: string | null;
  created_at: string;
}

export interface RoiSummary {
  totalRevenue: number;
  totalCogs: number;
  netProfit: number;
  totalAdSpend: number;
  roiPercent: number;
  orderCount: number;
  dailySeries: {
    date: string;
    revenue: number;
    netProfit: number;
    adSpend: number;
    roiPercent: number;
  }[];
}

export interface CartItem {
  key: string;
  productId: string;
  title: string;
  slug: string;
  sku: string;
  imageUrl: string;
  variantId: string | null;
  variantName: string | null;
  unitPrice: number;
  maxStock: number;
  quantity: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SuperadminMetrics {
  totalTenants: number;
  activeTenants: number;
  expiredTenants: number;
  suspendedTenants: number;
  customDomainsConnected: number;
  totalMrr: number;
}

export interface VercelDomainDnsInstruction {
  type: "CNAME" | "A" | "TXT";
  name: string;
  value: string;
  purpose: string;
}

export interface PublicOrderTracking {
  order_number: string;
  tracking_number: string;
  status: OrderStatus;
  city: string;
  payment_method: PaymentMethod;
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: {
    id: string;
    product_title: string;
    variant_name: string | null;
    quantity: number;
    line_total: number;
    image_url: string | null;
  }[];
}

export interface VercelDomainStatusResponse {
  domain: string;
  rootDomain?: string;
  wwwDomain?: string;
  variants?: {
    domain: string;
    verified: boolean;
    sslStatus: "active" | "pending" | "unconfigured";
    misconfigured: boolean;
  }[];
  configured: boolean;
  verified: boolean;
  sslStatus: "active" | "pending" | "unconfigured";
  misconfigured: boolean;
  vercelConfigured: boolean;
  dnsInstructions: VercelDomainDnsInstruction[];
  verification?: DomainVerificationRecord[];
  message: string;
}

export type AdminPermission =
  | "overview"
  | "orders"
  | "refunds"
  | "customers"
  | "products"
  | "contact"
  | "pages"
  | "testimonials"
  | "analytics"
  | "marketing"
  | "users"
  | "rewards"
  | "settings"
  | "recycle_bin";

export type RefundStatus = "Pending" | "Approved" | "Rejected" | "Refunded";

export interface RefundRequest {
  id: string;
  tenant_id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  reason: string;
  amount: number;
  status: RefundStatus;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: "New" | "Replied" | "Resolved";
  created_at: string;
}

export interface RecycleBinItem {
  id: string;
  tenant_id: string;
  source: string; // e.g. "Products", "Orders", "Customers", "Pages", "Testimonials", "Refunds", "Contact"
  item_id: string;
  title: string;
  payload: Record<string, unknown>;
  deleted_at: string;
  deleted_by?: string;
}

export interface Testimonial {
  id: string;
  tenant_id: string;
  customer_id?: string | null;
  customer_name: string;
  customer_location?: string;
  product_title?: string;
  rating: number;
  quote: string;
  is_published: boolean;
  created_at: string;
}

export type AdminRole = "owner" | "manager" | "staff";

export interface StoreUserAccount {
  id: string;
  tenant_id: string;
  full_name: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
  is_active: boolean;
  created_at: string;
}

export interface CustomerAccount {
  id: string;
  tenant_id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  country?: string;
  address: string;
  avatar_url?: string | null;
  saved_addresses?: CustomerSavedAddress[];
  read_alert_ids?: string[];
  bonus_points?: number;
  redeemed_points?: number;
  created_at: string;
}

export interface CustomerPointsSummary {
  earnedPoints: number;
  bonusPoints: number;
  redeemedPoints: number;
  availablePoints: number;
  pointValue: number;
}
