import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AuthorRow } from "@/lib/supabase/types";

export interface AdminAuthorItem extends AuthorRow {
  postCount: number;
}

export async function listAdminAuthors(): Promise<AdminAuthorItem[]> {
  const supabase = createSupabaseAdminClient();

  const [{ data: authorsData, error: authorsError }, { data: postsData, error: postsError }] =
    await Promise.all([
      supabase
        .from("authors")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("posts").select("author_id"),
    ]);

  if (authorsError) {
    throw new Error(`Failed to load authors: ${authorsError.message}`);
  }
  if (postsError) {
    throw new Error(`Failed to load author post counts: ${postsError.message}`);
  }

  const counts = new Map<string, number>();
  for (const post of postsData ?? []) {
    if (post.author_id) {
      counts.set(post.author_id, (counts.get(post.author_id) ?? 0) + 1);
    }
  }

  return (authorsData ?? []).map((author) => ({
    ...author,
    postCount: counts.get(author.id) ?? 0,
  }));
}

export async function listPostSlugsByAuthor(
  authorId: string
): Promise<string[]> {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("posts")
    .select("slug")
    .eq("author_id", authorId);

  if (error) {
    return [];
  }

  return (data ?? []).map((row) => row.slug);
}
