const DEFAULT_SITE_URL = "https://riznotes.vercel.app";

export function resolveSiteUrl(envUrl?: string | null): string {
  const trimmed = envUrl?.trim();
  if (!trimmed) {
    return DEFAULT_SITE_URL;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const siteConfig = {
  name: "Riz Notes",
  url: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  description:
    "Personal blog and technical notes on modern web development, React, Next.js, and software craftsmanship.",
  logo: "/riznotes-logo.png",
  promoImage: "/riznotes-promo.jpg",
  author: {
    name: "Rizky Ramadhan",
    position: "Content Writer",
    avatarUrl: "/authors/rizky-ramadhan.png",
  },
} as const;

export type SiteConfig = typeof siteConfig;
