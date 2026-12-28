"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  authorFormSchema,
  parseAuthorLinks,
} from "@/lib/admin/author-schema";
import { listPostSlugsByAuthor } from "@/lib/admin/authors";

export interface AuthorActionState {
  error: string | null;
  savedAt?: string | null;
}

function revalidateAuthorRelatedPaths(slugs: string[]) {
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin");
  revalidatePath("/admin/authors");
  revalidatePath("/admin/posts");
  for (const slug of slugs) {
    revalidatePath(`/blog/${slug}`);
  }
}

export async function saveAuthorAction(
  authorId: string | null,
  _prevState: AuthorActionState,
  formData: FormData
): Promise<AuthorActionState> {
  await requireAdmin();

  const rawAvatar = String(formData.get("avatar_url") ?? "").trim();
  const rawBio = String(formData.get("bio") ?? "");
  const rawLinks = String(formData.get("links") ?? "[]");

  let parsedRawLinks: unknown = [];
  try {
    parsedRawLinks = JSON.parse(rawLinks);
  } catch {
    return { error: "Invalid links format." };
  }

  const normalizedLinks = Array.isArray(parsedRawLinks)
    ? parsedRawLinks.filter(
        (item) =>
          item &&
          typeof item === "object" &&
          (String((item as { label?: unknown }).label ?? "").trim() !== "" ||
            String((item as { url?: unknown }).url ?? "").trim() !== "")
      )
    : [];

  const parsed = authorFormSchema.safeParse({
    name: formData.get("name"),
    position: formData.get("position"),
    avatar_url: rawAvatar || null,
    bio: rawBio,
    links: normalizedLinks,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid author input.",
    };
  }

  const supabase = createSupabaseAdminClient();
  const payload = parsed.data;
  const cleanLinks = parseAuthorLinks(payload.links);

  if (authorId) {
    const { error } = await supabase
      .from("authors")
      .update({
        name: payload.name,
        position: payload.position,
        avatar_url: payload.avatar_url ?? null,
        bio: payload.bio,
        links: cleanLinks,
      })
      .eq("id", authorId);

    if (error) {
      return { error: `Failed to update author: ${error.message}` };
    }

    const slugs = await listPostSlugsByAuthor(authorId);
    revalidateAuthorRelatedPaths(slugs);

    return {
      error: null,
      savedAt: new Date().toISOString(),
    };
  }

  const { error } = await supabase.from("authors").insert({
    name: payload.name,
    position: payload.position,
    avatar_url: payload.avatar_url ?? null,
    bio: payload.bio,
    links: cleanLinks,
  });

  if (error) {
    return { error: `Failed to create author: ${error.message}` };
  }

  revalidateAuthorRelatedPaths([]);
  return {
    error: null,
    savedAt: new Date().toISOString(),
  };
}

export async function deleteAuthorAction(
  authorId: string
): Promise<{ error: string | null }> {
  await requireAdmin();

  const slugs = await listPostSlugsByAuthor(authorId);
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("authors").delete().eq("id", authorId);

  if (error) {
    return { error: `Failed to delete author: ${error.message}` };
  }

  revalidateAuthorRelatedPaths(slugs);
  return { error: null };
}
