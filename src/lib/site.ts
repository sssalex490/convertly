export const SITE_NAME = "Convertly";
export const SITE_TAGLINE = "Convert and compress files privately — right in your browser.";
export const SITE_DESCRIPTION =
  "Free, open-source file converter and compressor. Convert images, merge and split PDFs, and more. Files never leave your device. No account, no ads, no tracking.";

/**
 * Public base URL used for canonical links, the sitemap and Open Graph.
 * Order: NEXT_PUBLIC_SITE_URL → Vercel production URL → localhost.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/**
 * Link to the source repository. Left empty until you set it, so the app never
 * shows a made-up URL. Set NEXT_PUBLIC_REPO_URL in your environment.
 */
export function getRepoUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_REPO_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export const NAV_LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/faq", label: "FAQ" },
  { href: "/privacy", label: "Privacy" },
  { href: "/settings", label: "Settings" },
] as const;
