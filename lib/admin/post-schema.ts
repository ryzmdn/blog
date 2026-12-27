import { z } from "zod";
import type { PostStatus } from "../supabase/types";

export const postStatusValues = ["draft", "published", "scheduled"] as const;

export const postFormSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(200),
    slug: z
      .string()
      .trim()
      .min(1, "Slug is required.")
      .max(200)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain only lowercase letters, numbers, and hyphens."
      ),
    description: z.string().trim().max(500).default(""),
    content_markdown: z.string().trim().min(1, "Content is required."),
    thumbnail_url: z.string().trim().nullable().optional(),
    status: z.enum(postStatusValues),
    published_at: z.string().trim().nullable().optional(),
    featured: z.boolean().default(false),
    tags: z.array(z.string().trim().min(1)).default([]),
    author_id: z
      .string()
      .uuid("Invalid author selection.")
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "scheduled") {
      if (!data.published_at) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["published_at"],
          message: "Scheduled posts require a publish date and time.",
        });
        return;
      }
      const parsed = new Date(data.published_at);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["published_at"],
          message: "Invalid publish date and time.",
        });
      }
    }
  });

export type PostFormPayload = z.infer<typeof postFormSchema>;

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(",")) {
    const tag = part.trim();
    if (!tag) {
      continue;
    }
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(tag);
    }
  }

  return result;
}

export function resolvePublishedAt(
  status: PostStatus,
  rawPublishedAt: string | null | undefined,
  now: Date = new Date()
): string | null {
  const trimmed = rawPublishedAt?.trim() ?? "";

  if (trimmed) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  if (status === "published") {
    return now.toISOString();
  }

  return null;
}

export function buildPostRevalidationPaths(
  slug: string,
  previousSlug?: string | null
): string[] {
  const paths = new Set<string>(["/", "/search", "/admin", "/admin/posts"]);
  if (slug) {
    paths.add(`/blog/${slug}`);
  }
  if (previousSlug && previousSlug !== slug) {
    paths.add(`/blog/${previousSlug}`);
  }
  return Array.from(paths);
}
