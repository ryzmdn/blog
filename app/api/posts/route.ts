import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyRequestApiKey } from "@/lib/api-auth";
import {
  apiCreatePostSchema,
  parsePagination,
} from "@/lib/api-posts-schema";
import {
  buildPostRevalidationPaths,
  resolvePublishedAt,
} from "@/lib/admin/post-schema";
import { calculateReadTime } from "@/lib/post-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const API_POST_SELECT =
  "id, slug, title, description, content_markdown, thumbnail_url, status, published_at, featured, tags, read_time, views, author_id, created_at, updated_at, authors(id, name, position, avatar_url)";

function revalidatePostPaths(paths: string[]) {
  for (const path of paths) {
    revalidatePath(path);
  }
}

export async function GET(request: Request) {
  const auth = verifyRequestApiKey(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const tag = searchParams.get("tag")?.trim();
    const query = searchParams.get("q")?.trim();
    const { limit, offset } = parsePagination(searchParams);

    const supabase = createSupabaseAdminClient();
    let dbQuery = supabase
      .from("posts")
      .select(API_POST_SELECT, { count: "exact" })
      .order("updated_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status === "draft" || status === "published" || status === "scheduled") {
      dbQuery = dbQuery.eq("status", status);
    }

    if (tag) {
      dbQuery = dbQuery.contains("tags", [tag]);
    }

    if (query) {
      dbQuery = dbQuery.or(`title.ilike.%${query}%,slug.ilike.%${query}%`);
    }

    const { data, count, error } = await dbQuery;

    if (error) {
      return NextResponse.json(
        { error: `Failed to fetch posts: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        data: data ?? [],
        pagination: {
          total: count ?? 0,
          limit,
          offset,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch posts.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = verifyRequestApiKey(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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

  const parsed = apiCreatePostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid post payload.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const supabase = createSupabaseAdminClient();

  const { data: existingSlug, error: slugError } = await supabase
    .from("posts")
    .select("id")
    .eq("slug", payload.slug)
    .maybeSingle();

  if (slugError) {
    return NextResponse.json(
      { error: `Failed to validate slug: ${slugError.message}` },
      { status: 500 }
    );
  }

  if (existingSlug) {
    return NextResponse.json(
      { error: `Slug "${payload.slug}" already exists.` },
      { status: 409 }
    );
  }

  const readTime = calculateReadTime(payload.content_markdown);
  const publishedAt = resolvePublishedAt(payload.status, payload.published_at);

  const { data, error } = await supabase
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
    .select(API_POST_SELECT)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: `Failed to create post: ${error?.message ?? "Unknown error"}` },
      { status: 500 }
    );
  }

  revalidatePostPaths(buildPostRevalidationPaths(payload.slug));
  return NextResponse.json({ data }, { status: 201 });
}
