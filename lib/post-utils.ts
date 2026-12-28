import type { AuthorRow, PostRow, PostStatus } from "./supabase/types";

export interface AuthorRecord {
  id: string;
  name: string;
  position: string;
  avatarUrl: string | null;
}

export interface PostSummary {
  id: string;
  slug: string;
  url: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  publishedAt: string;
  featured: boolean;
  tags: string[];
  readTime: number;
  views: number;
  author: AuthorRecord | null;
}

export interface Post extends PostSummary {
  contentMarkdown: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
}

export type PostSummaryRow = Omit<
  PostRow,
  "content_markdown" | "search_vector"
> & {
  authors?: AuthorRow | AuthorRow[] | null;
};

export type PostDetailRow = PostRow & {
  authors?: AuthorRow | AuthorRow[] | null;
};

export type PostWithAuthorRow = PostDetailRow;

export function formatDate(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function calculateReadTime(markdown: string): number {
  const plainText = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~-]+/g, " ")
    .trim();

  if (!plainText) {
    return 1;
  }

  const wordCount = plainText.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function isPostPublishedNow(
  post: { status: PostStatus; publishedAt: string | null },
  now: Date = new Date()
): boolean {
  if (
    (post.status !== "published" && post.status !== "scheduled") ||
    !post.publishedAt
  ) {
    return false;
  }
  const publishedTime = new Date(post.publishedAt).getTime();
  if (Number.isNaN(publishedTime)) {
    return false;
  }
  return publishedTime <= now.getTime();
}

function extractAuthorRow(
  authors: AuthorRow | AuthorRow[] | null | undefined
): AuthorRow | null {
  if (!authors) {
    return null;
  }
  if (Array.isArray(authors)) {
    return authors[0] ?? null;
  }
  return authors;
}

export function mapAuthorRow(
  row: AuthorRow | null | undefined
): AuthorRecord | null {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    position: row.position,
    avatarUrl: row.avatar_url,
  };
}

export function mapPostRowToSummary(row: PostSummaryRow): PostSummary {
  const authorRow = extractAuthorRow(row.authors);

  return {
    id: row.id,
    slug: row.slug,
    url: `/blog/${row.slug}`,
    title: row.title,
    description: row.description,
    thumbnailUrl: row.thumbnail_url,
    publishedAt: row.published_at ?? row.created_at,
    featured: row.featured,
    tags: Array.isArray(row.tags) ? row.tags : [],
    readTime: row.read_time > 0 ? row.read_time : 1,
    views: Number(row.views) || 0,
    author: mapAuthorRow(authorRow),
  };
}

export function mapPostRowToPost(row: PostDetailRow): Post {
  return {
    ...mapPostRowToSummary(row),
    contentMarkdown: row.content_markdown,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function sortPostsByPublishedAtDesc<T extends { publishedAt: string }>(
  posts: T[]
): T[] {
  return [...posts].sort((a, b) => {
    const dateA = new Date(a.publishedAt).getTime();
    const dateB = new Date(b.publishedAt).getTime();
    return dateB - dateA;
  });
}

export function buildTagCounts(posts: PostSummary[]): {
  tags: string[];
  counts: Record<string, number>;
} {
  const uniqueTags = Array.from(
    new Set(posts.flatMap((post) => post.tags))
  ).sort((a, b) => a.localeCompare(b));

  const tags = ["All", ...uniqueTags];
  const counts: Record<string, number> = {
    All: posts.length,
  };

  for (const tag of uniqueTags) {
    counts[tag] = posts.filter((post) => post.tags.includes(tag)).length;
  }

  return { tags, counts };
}

export function filterPostsByTag(
  posts: PostSummary[],
  selectedTag: string
): PostSummary[] {
  if (!selectedTag || selectedTag === "All") {
    return posts;
  }
  return posts.filter((post) => post.tags.includes(selectedTag));
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ");
}

export type PostSortOption = "newest" | "oldest" | "most-viewed" | "quickest";

export function normalizeSortOption(value?: string | null): PostSortOption {
  if (
    value === "oldest" ||
    value === "most-viewed" ||
    value === "quickest" ||
    value === "newest"
  ) {
    return value;
  }
  return "newest";
}

export function sortPosts(
  posts: PostSummary[],
  sort: PostSortOption
): PostSummary[] {
  return [...posts].sort((a, b) => {
    if (sort === "oldest") {
      return (
        new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
      );
    }
    if (sort === "most-viewed") {
      if (b.views !== a.views) {
        return b.views - a.views;
      }
      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }
    if (sort === "quickest") {
      if (a.readTime !== b.readTime) {
        return a.readTime - b.readTime;
      }
      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }
    return (
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  });
}

export function filterPosts(
  posts: PostSummary[],
  options: {
    tag?: string;
    featuredOnly?: boolean;
    sort?: PostSortOption;
  }
): PostSummary[] {
  let result = filterPostsByTag(posts, options.tag ?? "All");
  if (options.featuredOnly) {
    result = result.filter((post) => post.featured);
  }
  return sortPosts(result, options.sort ?? "newest");
}
