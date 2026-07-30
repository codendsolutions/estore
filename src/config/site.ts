// Fallback only — the live site reads branding/contact/commerce settings from
// the database via useSiteSettings() (see src/hooks/useSiteSettings.ts and the
// admin panel's Site Settings tab). This object is used for the instant
// first-paint fallback before that fetch resolves, and to seed the database
// (prisma/seed.ts) on a fresh install. Edit content through the admin panel,
// not this file, once the app is running.
const env = import.meta.env;

export const siteConfig = {
  brandName: env.VITE_BRAND_NAME || 'Velvet & Vow',
  tagline: env.VITE_TAGLINE || 'Cosmetics & Grooming',
  supportEmail: env.VITE_SUPPORT_EMAIL || 'support@velvetandvow.com',
  phonePrimary: env.VITE_PHONE_PRIMARY || '+92 300 1234567',
  phoneSecondary: env.VITE_PHONE_SECONDARY || '+92 51 9876543',
  whatsapp: env.VITE_WHATSAPP || '+92 300 1234567',
  addressLine1: env.VITE_ADDRESS_LINE1 || 'Plot 14, Sector F-7 Markaz, Islamabad',
  addressLine2: env.VITE_ADDRESS_LINE2 || 'Gulberg Galleria, Main Boulevard, Lahore',
  businessHours: env.VITE_BUSINESS_HOURS || 'Mon–Sat: 9:00 AM – 9:00 PM PST',
  socials: {
    instagram: env.VITE_INSTAGRAM || '',
    facebook: env.VITE_FACEBOOK || '',
    tiktok: env.VITE_TIKTOK || '',
  },
  freeShippingThreshold: Number(env.VITE_FREE_SHIPPING_THRESHOLD) || 3500,
};
