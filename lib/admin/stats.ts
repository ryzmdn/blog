import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PostStatus } from "@/lib/supabase/types";
import {
  computeDashboardStats,
  type DashboardStats,
} from "@/lib/admin/stats-utils";

export interface RecentAdminPost {
  id: string;
  slug: string;
  title: string;
  status: PostStatus;
  views: number;
  publishedAt: string | null;
  updatedAt: string;
  authorName: string | null;
}

export interface DashboardOverviewData {
  stats: DashboardStats;
  recentPosts: RecentAdminPost[];
}

interface RawPostOverviewRow {
  id: string;
  slug: string;
  title: string;
  status: PostStatus;
  views: number;
  published_at: string | null;
  updated_at: string;
  authors: { name: string } | { name: string }[] | null;
}

function extractAuthorName(
  authors: { name: string } | { name: string }[] | null
): string | null {
  if (!authors) {
    return null;
  }
  if (Array.isArray(authors)) {
    return authors[0]?.name ?? null;
  }
  return authors.name ?? null;
}

export async function getDashboardOverview(): Promise<DashboardOverviewData> {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, slug, title, status, views, published_at, updated_at, authors(name)"
    )
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load dashboard overview: ${error.message}`);
  }

  const rows = (data ?? []) as RawPostOverviewRow[];
  const stats = computeDashboardStats(rows);

  const recentPosts: RecentAdminPost[] = rows.slice(0, 5).map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    views: Number(row.views) || 0,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    authorName: extractAuthorName(row.authors),
  }));

  return {
    stats,
    recentPosts,
  };
}
