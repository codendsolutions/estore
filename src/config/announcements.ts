// Fallback/seed data only — the live ticker is DB-backed (SiteSettings.announcements)
// and edited from the admin panel's Site Settings tab. This array is the
// first-paint fallback (see useSiteSettings.ts) and the seed source for a
// fresh install (prisma/seed.ts).
import { Announcement } from '../types';

export const ANNOUNCEMENTS: Announcement[] = [
  { id: 'free-delivery', text: 'Free Express Delivery on orders over Rs. 3,500 | Men & Women Beauty Collections' },
  { id: 'new-arrivals', text: 'New Arrivals Weekly — Fresh Skincare & Grooming Drops Every Friday' },
  { id: 'dermatologist', text: '100% Dermatologist Tested & Cruelty-Free Formulas' },
  { id: 'tracking', text: 'Real-Time Software Order Tracking on Every Purchase' },
];
