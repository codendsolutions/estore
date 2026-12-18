# DESIGN.md — UI/UX & Design System

## 1. Layout & Widths
- **Storefront & Customer Panel Container:** `mx-auto w-full max-w-6xl px-4 sm:px-6` (consistent width across all pages).
- **Storefront Header:** Fixed/sticky across desktop and mobile; body scrolls beneath.
- **Admin Panel:** Fixed sidebar (`lg:w-60`) and fixed top bar (`h-14`). Only the inner feature viewport scrolls (`overflow-y-auto no-scrollbar`).
- **Customer Panel:** Fixed-height desktop layout (`lg:h-[580px]`) for sidebar and content pane so lists scroll internally without page bloat.

## 2. Branding & Theme Tokens
- Configurable per tenant via `tenant_theme_settings`:
  - `theme_color` (default `#1d4332`) — primary buttons, active nav, banners
  - `accent_color` (default `#c5a869`) — borders, highlights
  - `background_color` (default `#f6f2ea`) — warm editorial storefront canvas
- **Logo Display:**
  - Customer Panel sidebar & Login screen: show **only** the brand logo image (no store name text, no boxed/rounded icon frame on login).

## 3. Typography & Forms
- **Customer Panel Standard Scale:**
  - Section headings: `text-lg font-semibold` (no oversized `text-2xl`/`text-3xl` inside panel cards).
  - Body & inputs: `text-sm`.
  - Metadata, badges, helper text: `text-xs`.
- **Form Labels (Customer Panel):**
  - Do **not** render `<label>` titles above input boxes in Customer Panel forms; use clear **English** `placeholder` attributes inside each input.
  - Keep all Customer Panel copy in English (no Urdu/Roman-Urdu in field placeholders or UI labels).

## 4. Product Card Styles (`ProductCard.tsx`)
Controlled via Admin Settings (`theme.product_card_style`):
- `classic` — `rounded-2xl border bg-white p-3 shadow-xs` with `accentColor` border (default).
- `rounded` — `rounded-3xl border bg-white p-3.5 shadow-sm` with `accentColor` border.
- `minimal` — `rounded-lg border border-slate-200/80 bg-white/80 p-2.5` (flat).
- `elevated` — `rounded-2xl border border-slate-100 bg-white p-3.5 shadow-md hover:-translate-y-0.5 hover:shadow-xl`.

## 5. Unified Transparent Loader & Overlays
- Used consistently across **Website**, **Customer Panel**, and **Admin Panel** (`src/app/admin/loading.tsx`, `AdminShell.tsx`, `CustomerAccountClient.tsx`):
  - Transparent centered overlay (`fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 pointer-events-none`) — no white card/border box.
  - Icon: `/codend-icon.png` (`h-12 w-12 animate-pulse object-contain drop-shadow-md`).
  - Caption: `please wait...` (`text-xs font-medium tracking-wide text-slate-700`).
- **Customer Logout Overlay:** `600ms` (`0.6s`) centered overlay showing `/codend-icon.png` + `"Thank you for visiting..."` before redirecting Home.

## 6. Mobile Responsiveness Rules
- Products page: `Newest` sort button aligned directly opposite `All Products` heading (compact width).
- Contact page: social icons centered in a row.
- WhatsApp floating button: slightly above the footer (not floating too high).
- Mobile Customer Panel uses horizontal pill navigation (`no-scrollbar overflow-x-auto`).
