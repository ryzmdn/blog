"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { calculateReadTime } from "@/lib/post-utils";
import {
  buildPostRevalidationPaths,
  parseTagsInput,
  postFormSchema,
  resolvePublishedAt,
} from "@/lib/admin/post-schema";

export interface PostFormState {
  error: string | null;
  savedAt?: string | null;
}

function revalidatePaths(paths: string[]) {
  for (const path of paths) {
    revalidatePath(path);
  }
}

export async function savePostAction(
  postId: string | null,
  _prevState: PostFormState,
  formData: FormData
): Promise<PostFormState> {
  await requireAdmin();

  const rawAuthorId = String(formData.get("author_id") ?? "").trim();
  const rawThumbnail = String(formData.get("thumbnail_url") ?? "").trim();
  const rawPublishedAt = String(formData.get("published_at") ?? "").trim();
  const rawTags = String(formData.get("tags") ?? "");

  const parsed = postFormSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    content_markdown: formData.get("content_markdown"),
    thumbnail_url: rawThumbnail || null,
    status: formData.get("status"),
    published_at: rawPublishedAt || null,
    featured: formData.get("featured") === "on",
    tags: parseTagsInput(rawTags),
    author_id: rawAuthorId || null,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid post input.",
    };
  }

  const payload = parsed.data;
  const supabase = createSupabaseAdminClient();

  let slugQuery = supabase
    .from("posts")
    .select("id")
    .eq("slug", payload.slug);

  if (postId) {
    slugQuery = slugQuery.neq("id", postId);
  }

  const { data: existingSlug, error: slugCheckError } =
    await slugQuery.maybeSingle();

  if (slugCheckError) {
    return { error: `Failed to validate slug: ${slugCheckError.message}` };
  }

  if (existingSlug) {
    return { error: `Slug "${payload.slug}" is already in use.` };
  }

  const readTime = calculateReadTime(payload.content_markdown);
  const publishedAt = resolvePublishedAt(payload.status, payload.published_at);

  if (postId) {
    const { data: previousPost } = await supabase
      .from("posts")
      .select("slug")
      .eq("id", postId)
      .maybeSingle();

    const { error: updateError } = await supabase
      .from("posts")
      .update({
        title: payload.title,
        slug: payload.slug,
        description: payload.description,
        content_markdown: payload.content_markdown,
        thumbnail_url: payload.thumbnail_url ?? null,
        status: payload.status,
        published_at: publishedAt,
        featured: payload.featured,
        tags: payload.tags,
        read_time: readTime,
        author_id: payload.author_id ?? null,
      })
      .eq("id", postId);

    if (updateError) {
      return { error: `Failed to update post: ${updateError.message}` };
    }

    revalidatePaths(
      buildPostRevalidationPaths(payload.slug, previousPost?.slug)
    );

    return {
      error: null,
      savedAt: new Date().toISOString(),
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("posts")
    .insert({
      title: payload.title,
      slug: payload.slug,
      description: payload.description,
      content_markdown: payload.content_markdown,
      thumbnail_url: payload.thumbnail_url ?? null,
      status: payload.status,
      published_at: publishedAt,
      featured: payload.featured,
      tags: payload.tags,
      read_time: readTime,
      author_id: payload.author_id ?? null,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    return {
      error: `Failed to create post: ${insertError?.message ?? "Unknown error"}`,
    };
  }

  revalidatePaths(buildPostRevalidationPaths(payload.slug));
  redirect(`/admin/posts/${inserted.id}`);
}

export async function deletePostAction(
  postId: string,
  slug: string
): Promise<{ error: string | null }> {
  await requireAdmin();

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("posts").delete().eq("id", postId);

  if (error) {
    return { error: `Failed to delete post: ${error.message}` };
  }

  revalidatePaths(buildPostRevalidationPaths(slug));
  return { error: null };
}

export async function publishPostNowAction(
  postId: string,
  slug: string
): Promise<{ error: string | null }> {
  await requireAdmin();

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase
    .from("posts")
    .update({
      status: "published",
      published_at: new Date().toISOString(),
    })
    .eq("id", postId);

  if (error) {
    return { error: `Failed to publish post: ${error.message}` };
  }

  revalidatePaths(buildPostRevalidationPaths(slug));
  return { error: null };
}
