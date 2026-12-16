import { Globe } from "lucide-react";
import type { SocialLinkItem, SocialPlatform, TenantThemeSettings } from "@/types/store";

export const SOCIAL_PLATFORM_OPTIONS: {
  key: SocialPlatform;
  label: string;
  placeholder: string;
}[] = [
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/yourbrand" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/yourbrand" },
  { key: "twitter", label: "Twitter / X", placeholder: "https://x.com/yourbrand" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@yourbrand" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@yourbrand" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/yourbrand" },
  { key: "pinterest", label: "Pinterest", placeholder: "https://pinterest.com/yourbrand" },
  { key: "snapchat", label: "Snapchat", placeholder: "https://snapchat.com/add/yourbrand" },
  { key: "threads", label: "Threads", placeholder: "https://threads.net/@yourbrand" },
  { key: "whatsapp", label: "WhatsApp Channel / Link", placeholder: "https://wa.me/923001234567" },
  { key: "website", label: "Website / Blog", placeholder: "https://yourbrand.com" },
];

export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function resolveThemeSocialLinks(
  theme?: Pick<
    TenantThemeSettings,
    "social_links" | "twitter_url" | "instagram_url" | "facebook_url"
  > | null
): SocialLinkItem[] {
  if (!theme) return [];
  if (Array.isArray(theme.social_links) && theme.social_links.length > 0) {
    return theme.social_links
      .filter((item) => item && item.url && item.url.trim())
      .map((item, idx) => ({
        id: item.id || `social-${idx}`,
        platform: item.platform || "website",
        url: normalizeExternalUrl(item.url),
      }));
  }

  const fallback: SocialLinkItem[] = [];
  if (theme.facebook_url?.trim()) {
    fallback.push({
      id: "legacy-facebook",
      platform: "facebook",
      url: normalizeExternalUrl(theme.facebook_url),
    });
  }
  if (theme.instagram_url?.trim()) {
    fallback.push({
      id: "legacy-instagram",
      platform: "instagram",
      url: normalizeExternalUrl(theme.instagram_url),
    });
  }
  if (theme.twitter_url?.trim()) {
    fallback.push({
      id: "legacy-twitter",
      platform: "twitter",
      url: normalizeExternalUrl(theme.twitter_url),
    });
  }
  return fallback;
}

export function getSocialPlatformLabel(platform: SocialPlatform): string {
  return SOCIAL_PLATFORM_OPTIONS.find((opt) => opt.key === platform)?.label || "Social";
}

export function SocialPlatformIcon({
  platform,
  className = "h-4 w-4",
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case "twitter":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5Zm9.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7v-7h-2v-3h2V9.5A3.5 3.5 0 0 1 15.5 6H18v3h-2a1 1 0 0 0-1 1v1h3l-.5 3H15v7h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.47a2.75 2.75 0 0 0-1.94 1.94C2 8.91 2 12 2 12s0 3.09.42 4.81a2.75 2.75 0 0 0 1.94 1.94c1.71.47 7.64.47 7.64.47s5.93 0 7.64-.47a2.75 2.75 0 0 0 1.94-1.94C22 15.09 22 12 22 12s0-3.09-.42-4.81ZM10 15.25v-6.5L15.75 12 10 15.25Z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.24 8.24 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.28Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14Zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75ZM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68Zm1.39 9.94v-8.37H5.5v8.37h2.77Z" />
        </svg>
      );
    case "pinterest":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.48 2 12c0 4.24 2.65 7.86 6.39 9.29-.09-.78-.17-1.98.04-2.83.18-.77 1.18-5.01 1.18-5.01s-.3-.6-.3-1.49c0-1.4.81-2.44 1.82-2.44.86 0 1.27.64 1.27 1.41 0 .86-.55 2.15-.83 3.34-.24 1 .49 1.81 1.48 1.81 1.78 0 3.14-1.88 3.14-4.59 0-2.4-1.72-4.08-4.18-4.08-2.85 0-4.52 2.14-4.52 4.34 0 .86.33 1.78.75 2.28.08.1.09.19.07.29-.08.31-.25 1-.28 1.14-.04.18-.15.22-.34.13-1.25-.58-2.03-2.41-2.03-3.88 0-3.16 2.3-6.06 6.62-6.06 3.47 0 6.17 2.48 6.17 5.79 0 3.45-2.18 6.23-5.2 6.23-1.01 0-1.97-.53-2.3-1.15l-.62 2.38c-.23.87-.84 1.96-1.25 2.62.94.29 1.94.45 2.97.45 5.52 0 10-4.48 10-10S17.52 2 12 2Z" />
        </svg>
      );
    case "snapchat":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M12.06 2c2.99.04 5.19 2.23 5.2 5.44l-.01 1.44c.42.19.86.11 1.18-.05.28-.14.54-.16.77-.06.45.2.69.68.56 1.15-.12.44-.58.65-1.14.88-.47.19-.74.36-.73.7.02.45.55 1.38 1.56 2.16.46.35.97.62 1.45.77.31.1.54.36.56.69.03.41-.26.81-.74.99-.56.21-1.14.34-1.7.46-.22.05-.34.23-.39.46-.07.3-.16.65-.41.86-.23.2-.55.22-.89.17-.55-.08-1.14-.14-1.85.13-.72.28-1.36.93-2.1 1.44-.48.33-1.01.55-1.56.55s-1.08-.22-1.56-.55c-.74-.51-1.38-1.16-2.1-1.44-.71-.27-1.3-.21-1.85-.13-.34.05-.66.03-.89-.17-.25-.21-.34-.56-.41-.86-.05-.23-.17-.41-.39-.46-.56-.12-1.14-.25-1.7-.46-.48-.18-.77-.58-.74-.99.02-.33.25-.59.56-.69.48-.15.99-.42 1.45-.77 1.01-.78 1.54-1.71 1.56-2.16.01-.34-.26-.51-.73-.7-.56-.23-1.02-.44-1.14-.88-.13-.47.11-.95.56-1.15.23-.1.49-.08.77.06.32.16.76.24 1.18.05l-.01-1.44C6.87 4.23 9.07 2.04 12.06 2Z" />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
          <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.563c-1.108-3.949-3.713-5.95-7.742-5.978-2.971.02-5.238.99-6.737 2.884C4.567 6.848 3.816 9.19 3.79 12c.027 2.81.778 5.151 2.222 6.966 1.499 1.894 3.766 2.863 6.736 2.884 2.596-.018 4.65-.655 6.103-1.894 1.547-1.319 2.345-3.171 2.371-5.505.012-1.088-.245-1.995-.763-2.695-.466-.63-1.15-1.07-2.037-1.318a6.814 6.814 0 0 1-.482 3.368c-.515 1.158-1.36 2.028-2.444 2.517-.986.445-2.164.59-3.318.409-1.196-.187-2.17-.737-2.743-1.548-.601-.85-.742-1.982-.388-3.103.337-1.073 1.074-1.933 2.13-2.487.984-.515 2.203-.758 3.628-.725.573.014 1.132.067 1.665.156-.137-.788-.408-1.4-.814-1.829-.5-.529-1.26-.808-2.257-.83h-.086c-1.051 0-1.946.375-2.592 1.086l-1.608-1.404C8.404 5.792 9.818 5.2 11.494 5.2h.129c3.058.07 4.782 1.842 5.025 5.106 1.326.447 2.357 1.155 3.046 2.115.805 1.12 1.2 2.48 1.175 4.041-.035 2.957-1.057 5.331-3.038 7.056C15.967 25.134 13.428 24 12.186 24Z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 32 32" className={`${className} fill-current`} aria-hidden="true">
          <path d="M16.04 2.67c-7.36 0-13.33 5.97-13.33 13.33 0 2.35.61 4.64 1.77 6.66L2.67 29.33l6.85-1.79a13.28 13.28 0 0 0 6.52 1.71c7.36 0 13.33-5.97 13.33-13.33S23.4 2.67 16.04 2.67Zm7.77 18.88c-.33.92-1.91 1.76-2.64 1.87-.68.1-1.54.14-2.49-.16-.58-.18-1.32-.43-2.27-.84-3.99-1.72-6.6-5.73-6.8-6-.2-.26-1.62-2.16-1.62-4.12 0-1.96 1.03-2.92 1.39-3.32.36-.4.79-.5 1.05-.5.26 0 .53 0 .76.01.24.01.57-.09.89.68.33.79 1.12 2.74 1.22 2.94.1.2.17.43.03.69-.13.26-.2.43-.4.66-.2.23-.42.51-.6.69-.2.2-.41.42-.18.82.23.4 1.04 1.71 2.23 2.77 1.53 1.36 2.82 1.78 3.22 1.98.4.2.63.17.86-.1.23-.26.99-1.15 1.25-1.55.26-.4.53-.33.89-.2.36.13 2.31 1.09 2.7 1.29.4.2.66.3.76.46.1.17.1.96-.23 1.88Z" />
        </svg>
      );
    case "website":
    default:
      return <Globe className={className} />;
  }
}
