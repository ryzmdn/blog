import type { Post, PostSummary } from "./post-utils";

export interface SitemapPostEntry {
  slug: string;
  publishedAt: string;
  updatedAt?: string;
}

export interface SitemapItem {
  url: string;
  lastModified?: string | Date;
  changeFrequency?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
}

export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

export function buildCanonicalUrl(baseUrl: string, pathname = "/"): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (cleanPath === "/") {
    return `${cleanBase}/`;
  }
  return `${cleanBase}${cleanPath.replace(/\/+$/, "")}`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildSitemapEntries(params: {
  baseUrl: string;
  posts: SitemapPostEntry[];
  includeAbout?: boolean;
}): SitemapItem[] {
  const { baseUrl, posts, includeAbout = false } = params;

  const entries: SitemapItem[] = [
    {
      url: buildCanonicalUrl(baseUrl, "/"),
      lastModified: posts[0]?.updatedAt ?? posts[0]?.publishedAt ?? new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  if (includeAbout) {
    entries.push({
      url: buildCanonicalUrl(baseUrl, "/about"),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const post of posts) {
    entries.push({
      url: buildCanonicalUrl(baseUrl, `/blog/${post.slug}`),
      lastModified: new Date(post.updatedAt ?? post.publishedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return entries;
}

export function buildRssFeedXml(params: {
  siteName: string;
  siteUrl: string;
  description: string;
  posts: PostSummary[];
}): string {
  const { siteName, siteUrl, description, posts } = params;
  const homeUrl = buildCanonicalUrl(siteUrl, "/");
  const feedUrl = buildCanonicalUrl(siteUrl, "/rss.xml");
  const lastBuildDate = posts[0]?.publishedAt
    ? new Date(posts[0].publishedAt).toUTCString()
    : new Date().toUTCString();

  const itemsXml = posts
    .map((post) => {
      const postUrl = buildCanonicalUrl(siteUrl, `/blog/${post.slug}`);
      const pubDate = new Date(post.publishedAt).toUTCString();
      const categoriesXml = post.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(postUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <description>${escapeXml(post.description)}</description>`,
        categoriesXml,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(siteName)}</title>`,
    `    <link>${escapeXml(homeUrl)}</link>`,
    `    <description>${escapeXml(description)}</description>`,
    "    <language>en-us</language>",
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    "  </channel>",
    "</rss>",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildBlogPostingJsonLd(params: {
  post: Post;
  siteUrl: string;
  siteName: string;
}): Record<string, unknown> {
  const { post, siteUrl, siteName } = params;
  const articleUrl = buildCanonicalUrl(siteUrl, `/blog/${post.slug}`);
  const imageUrl =
    post.thumbnailUrl ||
    buildCanonicalUrl(siteUrl, `/blog/${post.slug}/opengraph-image`);
  const authorName = post.author?.name || siteName;

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: [imageUrl],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: siteName,
      logo: {
        "@type": "ImageObject",
        url: buildCanonicalUrl(siteUrl, "/riznotes-logo.png"),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    keywords: post.tags.join(", "),
  };
}
