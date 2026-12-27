import { NextResponse } from "next/server";
import { normalizeSearchQuery, searchPosts } from "@/lib/posts";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("q") ?? "";
  const query = normalizeSearchQuery(rawQuery);

  if (!query) {
    return NextResponse.json({ query: "", results: [] }, { status: 200 });
  }

  try {
    const results = await searchPosts(query);
    return NextResponse.json({ query, results }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to search articles.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
