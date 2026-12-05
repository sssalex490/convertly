import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { TOOLS } from "@/lib/tools/meta";

const PAGES = ["", "/tools", "/faq", "/privacy", "/terms", "/contribute", "/settings"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const now = new Date();
  return [
    ...PAGES.map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.6,
    })),
    ...TOOLS.map((tool) => ({
      url: `${base}/tools/${tool.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
  ];
}
