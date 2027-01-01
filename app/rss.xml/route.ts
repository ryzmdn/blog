import { listPublishedPosts } from "@/lib/posts";
import { buildRssFeedXml } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const revalidate = 300;

export async function GET() {
  let posts: Awaited<ReturnType<typeof listPublishedPosts>> = [];

  try {
    posts = await listPublishedPosts();
  } catch {
    posts = [];
  }

  const xml = buildRssFeedXml({
    siteName: siteConfig.name,
    siteUrl: siteConfig.url,
    description: siteConfig.description,
    posts,
  });

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
