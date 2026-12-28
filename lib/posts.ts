import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { PostRow } from "@/lib/supabase/types";
import {
  resolveAboutProfile,
  type AboutAuthorProfile,
} from "@/lib/admin/author-schema";
import {
  buildTagCounts,
  mapPostRowToPost,
  mapPostRowToSummary,
  normalizeSearchQuery,
  sortPostsByPublishedAtDesc,
  type Post,
  type PostDetailRow,
  type PostSummary,
  type PostSummaryRow,
} from "@/lib/post-utils";

export * from "@/lib/post-utils";

export const POST_SUMMARY_SELECT =
  "id, slug, title, description, thumbnail_url, status, published_at, featured, tags, read_time, views, author_id, created_at, updated_at, authors(id, name, position, avatar_url, created_at, updated_at)";

export const POST_DETAIL_SELECT =
  "id, slug, title, description, content_markdown, thumbnail_url, status, published_at, featured, tags, read_time, views, author_id, created_at, updated_at, authors(id, name, position, avatar_url, created_at, updated_at)";

export async function listPublishedPosts(): Promise<PostSummary[]> {
  const supabase = createSupabasePublicClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select(POST_SUMMARY_SELECT)
    .in("status", ["published", "scheduled"])
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .order("published_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list published posts: ${error.message}`);
  }

  const rows = (data ?? []) as PostSummaryRow[];
  return sortPostsByPublishedAtDesc(rows.map(mapPostRowToSummary));
}

export async function getPublishedPostBySlug(
  slug: string
): Promise<Post | null> {
  if (!slug) {
    return null;
  }

  const supabase = createSupabasePublicClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select(POST_DETAIL_SELECT)
    .eq("slug", slug)
    .in("status", ["published", "scheduled"])
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch post "${slug}": ${error.message}`);
  }

  if (!data) {
    return null;
  }

  return mapPostRowToPost(data as PostDetailRow);
}

export async function getPostSlugs(): Promise<string[]> {
  const supabase = createSupabasePublicClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select("slug")
    .in("status", ["published", "scheduled"])
    .not("published_at", "is", null)
    .lte("published_at", nowIso);

  if (error) {
    throw new Error(`Failed to list post slugs: ${error.message}`);
  }

  return (data ?? []).map((row) => row.slug);
}

export async function listPublishedPostSitemapEntries(): Promise<
  { slug: string; publishedAt: string; updatedAt: string }[]
> {
  const supabase = createSupabasePublicClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("posts")
    .select("slug, published_at, updated_at, created_at")
    .in("status", ["published", "scheduled"])
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .order("published_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list sitemap posts: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    slug: row.slug,
    publishedAt: row.published_at ?? row.created_at,
    updatedAt: row.updated_at ?? row.published_at ?? row.created_at,
  }));
}

export async function getAllTagsWithCounts(): Promise<{
  tags: string[];
  counts: Record<string, number>;
}> {
  const posts = await listPublishedPosts();
  return buildTagCounts(posts);
}

export async function getRelatedPosts(
  slug: string,
  tags: string[] = [],
  limit = 3
): Promise<PostSummary[]> {
  const posts = await listPublishedPosts();

  return posts
    .filter((post) => post.slug !== slug)
    .map((post) => {
      const overlap = tags.filter((tag) => post.tags.includes(tag)).length;
      return { post, overlap };
    })
    .sort((a, b) => {
      if (a.overlap !== b.overlap) {
        return b.overlap - a.overlap;
      }
      return (
        new Date(b.post.publishedAt).getTime() -
        new Date(a.post.publishedAt).getTime()
      );
    })
    .slice(0, limit)
    .map((entry) => entry.post);
}

export async function searchPosts(query: string): Promise<PostSummary[]> {
  const normalized = normalizeSearchQuery(query);
  if (!normalized) {
    return [];
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase.rpc("search_posts", {
    search_query: normalized,
  });

  if (error) {
    throw new Error(`Failed to search posts: ${error.message}`);
  }

  const rows = (data ?? []) as PostRow[];
  return rows.map((row) => mapPostRowToSummary(row));
}

export async function getPrimaryAuthorProfile(): Promise<AboutAuthorProfile> {
  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("authors")
      .select("name, position, avatar_url, bio, links")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return resolveAboutProfile(null);
    }

    return resolveAboutProfile(data);
  } catch {
    return resolveAboutProfile(null);
  }
}
