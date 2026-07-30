import { useState, useEffect } from 'react';
import { SiteSettings } from '../types';
import { siteConfig } from '../config/site';
import { ANNOUNCEMENTS } from '../config/announcements';

// Instant first-paint fallback (env-driven) so the page never flashes empty
// contact/branding text while /api/settings loads. Live DB values replace it
// once fetched — see prisma/seed.ts, which seeds the DB from these same
// defaults on first install.
const fallbackSettings: SiteSettings = {
  id: 0,
  brandName: siteConfig.brandName,
  tagline: siteConfig.tagline,
  supportEmail: siteConfig.supportEmail,
  phonePrimary: siteConfig.phonePrimary,
  phoneSecondary: siteConfig.phoneSecondary,
  whatsapp: siteConfig.whatsapp,
  addressLine1: siteConfig.addressLine1,
  addressLine2: siteConfig.addressLine2,
  businessHours: siteConfig.businessHours,
  socials: siteConfig.socials,
  freeShippingThreshold: siteConfig.freeShippingThreshold,
  announcements: ANNOUNCEMENTS,
  updatedAt: '',
};

export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(fallbackSettings);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setSettings(data);
      })
      .catch((err) => console.error('Failed to load site settings:', err));
  }, []);

  return settings;
}
