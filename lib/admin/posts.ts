import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PostRow, PostStatus } from "@/lib/supabase/types";

export interface AdminAuthorOption {
  id: string;
  name: string;
  position: string;
}

export interface AdminPostListItem {
  id: string;
  slug: string;
  title: string;
  status: PostStatus;
  featured: boolean;
  views: number;
  readTime: number;
  publishedAt: string | null;
  updatedAt: string;
  authorName: string | null;
}

interface RawAdminPostRow extends PostRow {
  authors?: { id: string; name: string } | { id: string; name: string }[] | null;
}

function extractAuthorName(
  authors: { id: string; name: string } | { id: string; name: string }[] | null | undefined
): string | null {
  if (!authors) {
    return null;
  }
  if (Array.isArray(authors)) {
    return authors[0]?.name ?? null;
  }
  return authors.name ?? null;
}

export async function listAdminPosts(filters?: {
  status?: string;
  query?: string;
}): Promise<AdminPostListItem[]> {
  const supabase = createSupabaseAdminClient();

  let dbQuery = supabase
    .from("posts")
    .select(
      "id, slug, title, status, featured, views, read_time, published_at, updated_at, authors(id, name)"
    )
    .order("updated_at", { ascending: false });

  if (
    filters?.status &&
    (filters.status === "draft" ||
      filters.status === "published" ||
      filters.status === "scheduled")
  ) {
    dbQuery = dbQuery.eq("status", filters.status);
  }

  const searchTerm = filters?.query?.trim();
  if (searchTerm) {
    dbQuery = dbQuery.or(
      `title.ilike.%${searchTerm}%,slug.ilike.%${searchTerm}%`
    );
  }

  const { data, error } = await dbQuery;

  if (error) {
    throw new Error(`Failed to load admin posts: ${error.message}`);
  }

  const rows = (data ?? []) as RawAdminPostRow[];
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    featured: row.featured,
    views: Number(row.views) || 0,
    readTime: row.read_time,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    authorName: extractAuthorName(row.authors),
  }));
}

export async function getAdminPostById(id: string): Promise<PostRow | null> {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch post "${id}": ${error.message}`);
  }

  return data;
}

export async function listAuthorOptions(): Promise<AdminAuthorOption[]> {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("authors")
    .select("id, name, position")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to load authors: ${error.message}`);
  }

  return data ?? [];
}
