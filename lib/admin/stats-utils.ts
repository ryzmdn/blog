import type { PostStatus } from "../supabase/types";

export interface DashboardStats {
  totalPosts: number;
  publishedCount: number;
  draftCount: number;
  scheduledCount: number;
  totalViews: number;
}

export interface StatPostInput {
  status: PostStatus;
  views: number;
}

export function computeDashboardStats(
  posts: StatPostInput[]
): DashboardStats {
  let publishedCount = 0;
  let draftCount = 0;
  let scheduledCount = 0;
  let totalViews = 0;

  for (const post of posts) {
    if (post.status === "published") {
      publishedCount += 1;
    } else if (post.status === "draft") {
      draftCount += 1;
    } else if (post.status === "scheduled") {
      scheduledCount += 1;
    }

    totalViews += Math.max(0, Number(post.views) || 0);
  }

  return {
    totalPosts: posts.length,
    publishedCount,
    draftCount,
    scheduledCount,
    totalViews,
  };
}
