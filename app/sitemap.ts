import type { MetadataRoute } from "next";
import { listPublishedPostSitemapEntries } from "@/lib/posts";
import { buildSitemapEntries } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let posts: { slug: string; publishedAt: string; updatedAt: string }[] = [];

  try {
    posts = await listPublishedPostSitemapEntries();
  } catch {
    posts = [];
  }

  return buildSitemapEntries({
    baseUrl: siteConfig.url,
    posts,
    includeAbout: false,
  });
}
