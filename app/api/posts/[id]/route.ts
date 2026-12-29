import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyRequestApiKey } from "@/lib/api-auth";
import { apiUpdatePostSchema, isUuid } from "@/lib/api-posts-schema";
import {
  buildPostRevalidationPaths,
  resolvePublishedAt,
} from "@/lib/admin/post-schema";
import { calculateReadTime } from "@/lib/post-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PostUpdate } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

const API_POST_SELECT =
  "id, slug, title, description, content_markdown, thumbnail_url, status, published_at, featured, tags, read_time, views, author_id, created_at, updated_at, authors(id, name, position, avatar_url)";

function revalidatePostPaths(paths: string[]) {
  for (const path of paths) {
    revalidatePath(path);
  }
}

async function findPostByIdOrSlug(identifier: string) {
  const supabase = createSupabaseAdminClient();
  const column = isUuid(identifier) ? "id" : "slug";

  const { data, error } = await supabase
    .from("posts")
    .select(API_POST_SELECT)
    .eq(column, identifier)
    .maybeSingle();

  return { data, error };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = verifyRequestApiKey(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const { data, error } = await findPostByIdOrSlug(id);

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch post: ${error.message}` },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  return NextResponse.json({ data }, { status: 200 });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = verifyRequestApiKey(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const { data: existing, error: lookupError } = await findPostByIdOrSlug(id);

  if (lookupError) {
    return NextResponse.json(
      { error: `Failed to fetch post: ${lookupError.message}` },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = apiUpdatePostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid update payload.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const supabase = createSupabaseAdminClient();

  if (payload.slug && payload.slug !== existing.slug) {
    const { data: slugConflict, error: slugError } = await supabase
      .from("posts")
      .select("id")
      .eq("slug", payload.slug)
      .neq("id", existing.id)
      .maybeSingle();

    if (slugError) {
      return NextResponse.json(
        { error: `Failed to validate slug: ${slugError.message}` },
        { status: 500 }
      );
    }

    if (slugConflict) {
      return NextResponse.json(
        { error: `Slug "${payload.slug}" already exists.` },
        { status: 409 }
      );
    }
  }

  const nextStatus = payload.status ?? existing.status;
  const nextPublishedAtInput =
    payload.published_at !== undefined
      ? payload.published_at
      : existing.published_at;

  if (nextStatus === "scheduled" && !nextPublishedAtInput) {
    return NextResponse.json(
      { error: "Scheduled posts require published_at." },
      { status: 400 }
    );
  }

  const updateData: PostUpdate = {};
  if (payload.title !== undefined) updateData.title = payload.title;
  if (payload.slug !== undefined) updateData.slug = payload.slug;
  if (payload.description !== undefined)
    updateData.description = payload.description;
  if (payload.content_markdown !== undefined) {
    updateData.content_markdown = payload.content_markdown;
    updateData.read_time = calculateReadTime(payload.content_markdown);
  }
  if (payload.thumbnail_url !== undefined)
    updateData.thumbnail_url = payload.thumbnail_url;
  if (payload.status !== undefined) updateData.status = payload.status;
  if (payload.status !== undefined || payload.published_at !== undefined) {
    updateData.published_at = resolvePublishedAt(
      nextStatus,
      nextPublishedAtInput
    );
  }
  if (payload.featured !== undefined) updateData.featured = payload.featured;
  if (payload.tags !== undefined) updateData.tags = payload.tags;
  if (payload.author_id !== undefined) updateData.author_id = payload.author_id;

  const { data: updated, error: updateError } = await supabase
    .from("posts")
    .update(updateData)
    .eq("id", existing.id)
    .select(API_POST_SELECT)
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      {
        error: `Failed to update post: ${updateError?.message ?? "Unknown error"}`,
      },
      { status: 500 }
    );
  }

  revalidatePostPaths(
    buildPostRevalidationPaths(updated.slug, existing.slug)
  );
  return NextResponse.json({ data: updated }, { status: 200 });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = verifyRequestApiKey(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const { data: existing, error: lookupError } = await findPostByIdOrSlug(id);

  if (lookupError) {
    return NextResponse.json(
      { error: `Failed to fetch post: ${lookupError.message}` },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const supabase = createSupabaseAdminClient();
  const { error: deleteError } = await supabase
    .from("posts")
    .delete()
    .eq("id", existing.id);

  if (deleteError) {
    return NextResponse.json(
      { error: `Failed to delete post: ${deleteError.message}` },
      { status: 500 }
    );
  }

  revalidatePostPaths(buildPostRevalidationPaths(existing.slug));
  return NextResponse.json(
    { deleted: true, id: existing.id, slug: existing.slug },
    { status: 200 }
  );
}
