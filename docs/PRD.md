# PRD — CodEnd Multi-Tenant E-Commerce Store SaaS

## 1. Overview
A multi-tenant e-commerce SaaS platform where Superadmin creates tenant stores, each with its own custom domain/subdomain, storefront theme, CMS pages, catalog, Admin Panel, and Customer Panel.

## 2. Core Surfaces & Requirements

### A. Storefront (`/`, `/shop`, `/products/[slug]`, `/collections/[category]`, `/pages/[slug]`, `/track`, `/checkout`)
- Visiting a tenant domain/link opens the storefront Home directly (no manual tenant identifier needed).
- **Home Page:** CMS blocks managed by Admin (`hero_banner`, `product_grid`, `editorial_cards`, `feature_highlights`, `rich_text`, `faq`, `contact_form`, `inquiry_form`), featured products, and Admin-curated testimonials.
- **Products / Shop:** Bold headings (`Featured Products`, `All Products`), category filters with `Featured Products` tag first, header search icon searches active page content/products and navigates to matching page names on Enter.
- **Product Cards:** Respect Admin-configured `product_card_style` (`classic`, `rounded`, `minimal`, `elevated`). Display combined discount badge (`Save Rs X · -Y%`) beside price, `Featured` badge (or `Available Qty` if not featured), and multi-offer buttons.
- **Multi-Offer Pricing:** Clicking a multi-offer button (e.g. `Buy 2 Get 1 Free`) adds exact offer quantity and computes accurate unit/total pricing in cart & checkout.
- **Product Detail ("Buy it now"):** Auto-sliding image gallery (same speed as Home banner), short & long descriptions with `Before & After Effect` image, searchable tags, and multi-offer buttons.
- **Privacy Policy:** Created in Admin Pages, excluded from header nav, linked in footer.
- **Contact Page:** Height-matched map & left text, custom block icons, dynamic social links matching footer icon design.
- **Tracking:** Separate auto-generated tracking number per order (not equal to order `#`), realtime order status display.
- **Floating WhatsApp Icon:** Positioned slightly above footer on all responsive screens.

### B. Unified Authentication (`/account`, `/api/store/[tenantId]/unified-auth`)
- Single Email + Password login screen; automatically resolves tenant from URL/domain and routes Admin users to `/admin` and Customers to `/account`.
- Customer signup auto-logs in and opens Customer Panel. 1st-time checkout also creates a customer account.
- Logout resets header label back to `LOGIN` and redirects Home.

### C. Customer Panel (`/account`)
- Tabs: `Dashboard`, `My Orders`, `Refunds`, `Tracking`, `Address`, `Settings`, `Rewards`, `Continue Shopping`, `Checkout`.
- **My Orders:** Hide `Shop Now` / `Browse Products` CTA when `orders.length > 0`; show only when `orders.length === 0`.
- **Address:** Save multiple delivery addresses (add, delete, set default). Checkout shows saved addresses for one-click selection.
- **Settings:** Profile details (name, phone, city, country) and profile photo (`avatar_url`) upload shown in the top-right profile avatar icon.
- **Refunds:** Customer can submit refund requests **only** for orders whose status has been updated by Admin (`status !== "Pending"`). Real API-backed (`/api/store/[tenantId]/refunds`), single-row form with `Submit` button.
- **Alerts Bell:** Next to profile avatar; displays unread order status and refund alerts. Clicking marks read and removes from unread; unread items persist until read.
- **Rewards:** Shows active Admin reward policies only, points balance, and `Silver` / `Gold` / `Platinum` order-count streak tiers.
- **Logout:** Shows `"Thank you for visiting..."` overlay for `0.6s` (`600ms`) before redirecting Home.

### D. Admin Panel (`/admin/*`)
- **RBAC Groups (`src/lib/rbac.ts`):**
  - Operations: `Overview`, `Orders`, `Refunds`, `Customers` (including signup-only leads), `Products`, `Contact`
  - Growth & Brand: `Testimonials`, `ROI` (Analytics), `Marketing`
  - Administration: `Website Setting` (Pages), `Users & Permissions`, `Rewards`, `Settings`
  - Footer: `Recycle Bin`, `Version` (`YY.MM.Count`)
- **Rewards (`/admin/rewards`):** Enable/disable program, configure points per 100, welcome bonus, point value, active policy toggles, and Silver/Gold/Platinum streak tiers by order count.
- **Settings (`/admin/settings`):** Brand, colors, logo, header layout, **Product Card Style**, dynamic social links, courier shipping rules, promo codes, custom domains.
- **Products:** Short/long description, `Before & After Effect` image, multi-offer buttons, searchable tags, reliable image delete on edit.
